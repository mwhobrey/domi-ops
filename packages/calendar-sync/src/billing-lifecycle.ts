import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { isHostedDeployment, subscriptionAllowsWork, type Env } from "@domi-ops/config";
import { sendBillingLifecycleEmail } from "@domi-ops/auth";
import { billingBetaAdmissions, billingLifecycleNotices, householdMembers, households, householdSubscriptions, users, withSystemContext, type Database } from "@domi-ops/db";

const DAY = 86400000;
type Subscription = typeof householdSubscriptions.$inferSelect;
type Beta = Pick<typeof billingBetaAdmissions.$inferSelect, "trialEndsAt" | "convertedAt" | "feedbackCompletedAt">;
export type BillingNotice = { kind: string; anchorAt: Date; subject: string; text: string };
const date = (d: Date, timezone: string) => `${d.toLocaleString("en-US", { timeZone: timezone, dateStyle: "long", timeStyle: "short" })} (${timezone})`;

export function billingLifecyclePlan(sub: Subscription, beta: Beta | null, timezone: string, now: Date, recoveryPolicyEnabled: boolean): { readOnlySince: Date | null; notices: BillingNotice[] } {
  const notices: BillingNotice[] = [];
  const allowsWork = subscriptionAllowsWork(sub, now);
  const failureCutoff = sub.pastDueSince ? new Date(sub.pastDueSince.getTime() + 72 * 3600000) : null;
  const computedCutoff = sub.status === "past_due" ? failureCutoff : sub.status === "trialing" ? sub.trialEndsAt : sub.currentPeriodEnd;
  const readOnlySince = allowsWork ? null : sub.readOnlySince ?? (computedCutoff && computedCutoff <= now ? computedCutoff : now);
  const readOnlyText = "Writes, reminders, and background jobs are stopped. You can still read and export the records your permissions allow. Reactivation preserves this household, its history, files, members, and permissions.";
  if (sub.status === "past_due" && sub.pastDueSince && failureCutoff) {
    notices.push({ kind: "payment_failed", anchorAt: sub.pastDueSince, subject: "Domi Ops: payment failed", text: `Your household payment failed. Open Settings and choose Manage billing to update your payment method. Your 72-hour grace period ends ${date(failureCutoff, timezone)}. Writes, reminders, and background jobs stop at that time; authorized reads and exports remain available. Stripe may retry up to eight times over two weeks. Retries do not restart the grace period. A successful retry restores this same household.` });
  }
  const betaEnd = beta && !beta.convertedAt ? beta.trialEndsAt : null;
  if (betaEnd && beta?.feedbackCompletedAt && allowsWork) notices.push({ kind: "beta_extended", anchorAt: betaEnd, subject: "Domi Ops: founding beta extended", text: `Thank you for your private feedback. Your founding beta now ends ${date(betaEnd, timezone)} without billing, even if a card is attached. Both the trial and scheduled cancellation moved to that date. Any earlier paid-renewal choice no longer applies to this changed date. To continue paid access afterward, review and explicitly confirm Keep this household again in Settings.` });
  if (betaEnd && allowsWork && betaEnd.getTime() - now.getTime() <= 7 * DAY) notices.push({ kind: "beta_ending", anchorAt: betaEnd, subject: "Domi Ops: your founding beta ends soon", text: `Your founding beta ends ${date(betaEnd, timezone)} without billing, even if a card is attached. Writes, reminders, and background jobs stop then; authorized reads and exports remain available. To continue paid access, the owner must choose Keep this household, review the plan price and first charge date, and explicitly confirm.` });
  if (readOnlySince) notices.push({ kind: "read_only", anchorAt: readOnlySince, subject: "Domi Ops: your household is read-only", text: `${betaEnd ? `Your founding beta ended without automatic billing on ${date(betaEnd, timezone)}. ` : "Your household no longer has paid access. "}${readOnlyText}` });
  // This is a recovery cutoff, never a deletion job or a deletion-date promise.
  if (recoveryPolicyEnabled && readOnlySince) {
    const cutoff = new Date(readOnlySince.getTime() + 90 * DAY);
    if (cutoff.getTime() - now.getTime() <= 7 * DAY) notices.push({ kind: "recovery_ending", anchorAt: readOnlySince, subject: "Domi Ops: recovery window ending", text: `Your household's recovery window ends ${date(cutoff, timezone)}. Export the records your permissions allow or reactivate this same household in Settings. Contact support if you need help. This notice does not schedule deletion.` });
  }
  return { readOnlySince, notices };
}

export async function runBillingLifecycle(db: Database, env: Env, options: { now?: Date; send?: typeof sendBillingLifecycleEmail; householdIds?: string[] } = {}) {
  if (!isHostedDeployment(env) || !env.BILLING_LIFECYCLE_NOTICES_ENABLED || env.DEMO_MODE) return;
  const now = options.now ?? new Date();
  if (options.householdIds?.length === 0) return;
  const subscriptions = await withSystemContext(db, (tx) => tx.select({ householdId: householdSubscriptions.householdId }).from(householdSubscriptions).where(and(eq(householdSubscriptions.provider, "stripe"), options.householdIds ? inArray(householdSubscriptions.householdId, options.householdIds) : undefined)));
  let failed = false;
  for (const item of subscriptions) {
    try { await withSystemContext(db, async (tx) => {
      // Multiple workers share this lock. Re-evaluate access and owners before sending.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`billing-lifecycle:${item.householdId}`}, 0))`);
      const [sub] = await tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.householdId, item.householdId)).for("update");
      if (!sub?.stripeSubscriptionId) return;
      const [household] = await tx.select().from(households).where(eq(households.id, item.householdId));
      const [beta] = await tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.householdId, item.householdId));
      if (!household) return;
      const plan = billingLifecyclePlan(sub, beta ?? null, household.timezone ?? "UTC", now, env.RETENTION_RECOVERY_POLICY_ENABLED);
      if (plan.readOnlySince?.getTime() !== sub.readOnlySince?.getTime()) await tx.update(householdSubscriptions).set({ readOnlySince: plan.readOnlySince }).where(eq(householdSubscriptions.id, sub.id));
      const owners = await tx.select({ userId: users.id, email: users.email }).from(householdMembers).innerJoin(users, eq(householdMembers.userId, users.id)).where(and(eq(householdMembers.householdId, sub.householdId), eq(householdMembers.role, "owner"), isNull(householdMembers.accessRevokedAt)));
      const sentFailures = sub.status === "active" ? await tx.select().from(billingLifecycleNotices).where(and(eq(billingLifecycleNotices.householdId, sub.householdId), eq(billingLifecycleNotices.subscriptionId, sub.stripeSubscriptionId), eq(billingLifecycleNotices.kind, "payment_failed"))) : [];
      for (const owner of owners) {
        if (!owner.email) continue;
        const notices = [...plan.notices, ...sentFailures.filter((failure) => failure.sentAt && failure.ownerUserId === owner.userId).map((failure): BillingNotice => ({ kind: "payment_recovered", anchorAt: failure.anchorAt, subject: "Domi Ops: payment recovered", text: "Your payment succeeded. Paid access is restored to the same household with its history, files, members, and permissions. Open Settings to review billing." }))];
        for (const notice of notices) {
          const identity = { householdId: sub.householdId, ownerUserId: owner.userId, subscriptionId: sub.stripeSubscriptionId, kind: notice.kind, anchorAt: notice.anchorAt };
          await tx.insert(billingLifecycleNotices).values(identity).onConflictDoNothing();
          const [delivery] = await tx.select().from(billingLifecycleNotices).where(and(eq(billingLifecycleNotices.householdId, identity.householdId), eq(billingLifecycleNotices.ownerUserId, identity.ownerUserId), eq(billingLifecycleNotices.subscriptionId, identity.subscriptionId), eq(billingLifecycleNotices.kind, identity.kind), eq(billingLifecycleNotices.anchorAt, identity.anchorAt)));
          if (delivery.sentAt) continue;
          await (options.send ?? sendBillingLifecycleEmail)(env, { to: owner.email, subject: notice.subject, text: `${notice.text}\n\n${new URL("/settings", env.PUBLIC_APP_URL).toString()}`, messageId: `<billing-${delivery.id}@domi-ops.com>` });
          await tx.update(billingLifecycleNotices).set({ sentAt: now }).where(eq(billingLifecycleNotices.id, delivery.id));
        }
      }
    }); } catch { failed = true; }
  }
  if (failed) throw new Error("billing_lifecycle_delivery_failed");
}
