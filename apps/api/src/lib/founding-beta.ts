import Stripe from "stripe";
import { and, eq, sql } from "drizzle-orm";
import type { Env } from "@domi-ops/config";
import { billingBetaAdmissions, billingCheckoutIntents, billingKeepIntents, getBaseDb, withSystemContext, type Database } from "@domi-ops/db";
import { assertStarterPrice, betaCheckoutParameters, betaCodeHash, betaEmailHash, extendedBetaEnd, FOUNDING_BETA_DAYS, scheduleBetaEnd } from "./founding-beta-policy.js";

export class BetaAdmissionError extends Error {
  constructor(public readonly code: string, public readonly status: 400 | 409 | 503 = 400) { super(code); }
}

export async function lockBillingCustomer(db: Database, customerId: string) {
  await db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`billing:customer:${customerId}`}, 0))`);
}

export async function createBetaCheckout(db: Database, env: Env, stripe: Stripe, input: {
  code: string; email: string; principalKey: string; ownerUserId?: string;
}): Promise<string> {
  const email = input.email.trim().toLowerCase();
  if (!input.code || input.code.length > 128 || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BetaAdmissionError("invalid_beta_code");
  const base = getBaseDb(db);
  const { admission, intent } = await withSystemContext(base, async (tx) => {
    const [admission] = await tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.codeHash, betaCodeHash(input.code))).for("update");
    if (!admission || admission.approvedEmailHash !== betaEmailHash(email) || admission.expiresAt.getTime() <= Date.now() || admission.redeemedAt ||
        (admission.reservedPrincipalKey && admission.reservedPrincipalKey !== input.principalKey)) throw new BetaAdmissionError("invalid_beta_code");
    const principalKey = `beta:${admission.id}`;
    let [intent] = await tx.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.principalKey, principalKey));
    if (!intent) [intent] = await tx.insert(billingCheckoutIntents).values({ principalKey, plan: "monthly", expiresAt: new Date(Date.now() + 86400000) }).returning();
    await tx.update(billingBetaAdmissions).set({ reservedPrincipalKey: input.principalKey, checkoutIntentId: intent.id }).where(eq(billingBetaAdmissions.id, admission.id));
    return { admission, intent };
  });
  const appUrl = env.PUBLIC_APP_URL.replace(/\/$/, "");
  if (intent.stripeSessionId) {
    const previous = await stripe.checkout.sessions.retrieve(intent.stripeSessionId);
    if (previous.status === "complete") return `${appUrl}/setup?session_id=${encodeURIComponent(previous.id)}`;
    if (previous.status === "open" && previous.url) return previous.url;
    // Expired sessions cannot complete. A fresh admission retry is deliberate and
    // still uses the same reserved bearer identity; unknown outcomes are not rotated.
    if (previous.status === "expired") {
      await withSystemContext(base, async (tx) => {
        await tx.delete(billingCheckoutIntents).where(and(eq(billingCheckoutIntents.principalKey, intent.principalKey), eq(billingCheckoutIntents.id, intent.id)));
      });
      throw new BetaAdmissionError("checkout_expired_retry", 409);
    }
    throw new BetaAdmissionError("checkout_reconciliation_required", 409);
  }
  if (intent.expiresAt.getTime() <= Date.now()) throw new BetaAdmissionError("checkout_reconciliation_required", 409);
  const price = await stripe.prices.retrieve(env.STRIPE_PRICE_STARTER_MONTHLY!);
  assertStarterPrice(price, "monthly");
  const customer = intent.stripeCustomerId ? { id: intent.stripeCustomerId } : await stripe.customers.create({ email }, { idempotencyKey: `domi-beta-customer:${intent.id}` });
  await withSystemContext(base, (tx) => tx.update(billingCheckoutIntents).set({ stripeCustomerId: customer.id }).where(eq(billingCheckoutIntents.id, intent.id)));
  const session = await stripe.checkout.sessions.create({
    mode: "subscription", customer: customer.id,
    managed_payments: { enabled: false },
    line_items: [{ price: price.id, quantity: 1 }],
    ...betaCheckoutParameters(admission.id, intent.id),
    ...(input.ownerUserId ? { client_reference_id: input.ownerUserId } : {}),
    success_url: `${appUrl}/setup?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.PUBLIC_MARKETING_URL?.replace(/\/$/, "") ?? "https://domi-ops.com"}/beta?checkout=canceled`,
    custom_text: { submit: { message: "Your 60-day founding beta requires no card and ends without billing. Keep this household only if you explicitly choose a paid plan later." } },
  }, { idempotencyKey: `domi-beta-checkout:${intent.id}` });
  await withSystemContext(base, (tx) => tx.update(billingCheckoutIntents).set({ stripeSessionId: session.id }).where(eq(billingCheckoutIntents.id, intent.id)));
  if (!session.url) throw new BetaAdmissionError("checkout_unavailable", 503);
  return session.url;
}

/** Called inside the webhook transaction, before granting household access. */
export async function protectBetaSubscription(db: Database, stripe: Stripe, subscription: Stripe.Subscription): Promise<Stripe.Subscription | null> {
  const admissionId = subscription.metadata?.domiBetaAdmissionId;
  if (!admissionId) return subscription;
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  await lockBillingCustomer(db, customerId);
  const [admission] = await db.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, admissionId)).for("update");
  if (!admission || !admission.checkoutIntentId) throw new BetaAdmissionError("unrecognized_beta_subscription", 409);
  const [intent] = await db.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.id, admission.checkoutIntentId));
  if (!intent || intent.stripeCustomerId !== customerId || subscription.metadata.domiCheckoutIntentId !== intent.id) throw new BetaAdmissionError("beta_subscription_mismatch", 409);
  if (admission.stripeSubscriptionId && admission.stripeSubscriptionId !== subscription.id) {
    if (subscription.status !== "canceled") await stripe.subscriptions.cancel(subscription.id);
    return null;
  }
  // Finish an operator extension if Stripe committed it before a DB rollback.
  const feedbackMarker = subscription.metadata.domiBetaFeedbackCompletedAt;
  if (feedbackMarker && !admission.feedbackCompletedAt) {
    const feedbackAt = new Date(feedbackMarker);
    const start = admission.trialStartedAt ?? (subscription.trial_start ? new Date(subscription.trial_start * 1000) : null);
    const end = start ? extendedBetaEnd(start) : null;
    if (!start || !end || !Number.isFinite(feedbackAt.getTime()) || feedbackAt < start || feedbackAt > new Date() || subscription.cancel_at !== end.getTime() / 1000 || subscription.trial_end !== subscription.cancel_at || subscription.metadata.domiKeepIntentId) throw new BetaAdmissionError("beta_extension_reconciliation_required", 409);
    await db.update(billingBetaAdmissions).set({ trialEndsAt: end, feedbackCompletedAt: feedbackAt, convertedAt: null }).where(eq(billingBetaAdmissions.id, admission.id));
    await db.update(billingKeepIntents).set({ needsReview: true }).where(and(eq(billingKeepIntents.householdId, admission.householdId!), sql`${billingKeepIntents.completedAt} is null`));
    admission.trialEndsAt = end; admission.feedbackCompletedAt = feedbackAt; admission.convertedAt = null;
  }
  if (admission.convertedAt) return subscription;
  // A provider-side commit marker lets a retried webhook finish an accepted opt-in
  // after a DB failure, without reapplying the default beta cancellation.
  if (subscription.metadata.domiKeepIntentId) {
    const [keep] = await db.select().from(billingKeepIntents).where(eq(billingKeepIntents.id, subscription.metadata.domiKeepIntentId));
    if (keep?.confirmedAt && keep.householdId === admission.householdId && keep.priorSubscriptionId === subscription.id && keep.stripeSessionId) {
      await db.update(billingBetaAdmissions).set({ convertedAt: new Date() }).where(eq(billingBetaAdmissions.id, admission.id));
      return subscription;
    }
    throw new BetaAdmissionError("unrecognized_beta_conversion", 409);
  }
  if (!subscription.trial_start) throw new BetaAdmissionError("beta_trial_start_missing", 409);
  const startedAt = admission.trialStartedAt ?? new Date(subscription.trial_start * 1000);
  const endsAt = admission.trialEndsAt ?? new Date(startedAt.getTime() + FOUNDING_BETA_DAYS * 86400000);
  const protectedSubscription = await scheduleBetaEnd(stripe, subscription, admission.id, endsAt);
  await db.update(billingBetaAdmissions).set({ stripeSubscriptionId: subscription.id, trialStartedAt: startedAt, trialEndsAt: endsAt }).where(eq(billingBetaAdmissions.id, admission.id));
  return protectedSubscription;
}

export async function redeemBetaAdmission(db: Database, session: Stripe.Checkout.Session, subscription: Stripe.Subscription, householdId: string) {
  const admissionId = subscription.metadata?.domiBetaAdmissionId;
  if (!admissionId) return;
  const [admission] = await db.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, admissionId));
  const email = session.customer_details?.email ?? session.customer_email;
  if (!admission || !email || betaEmailHash(email) !== admission.approvedEmailHash || (admission.householdId && admission.householdId !== householdId)) throw new BetaAdmissionError("beta_setup_identity_mismatch", 409);
  await db.update(billingBetaAdmissions).set({ householdId, redeemedAt: admission.redeemedAt ?? new Date() }).where(eq(billingBetaAdmissions.id, admission.id));
}
