import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import type { Env } from "@domi-ops/config";
import { billingBetaAdmissions, billingLifecycleNotices, closeDb, createDb, householdMembers, households, householdSubscriptions, users, withSystemContext, type Database } from "@domi-ops/db";
import { billingLifecyclePlan, runBillingLifecycle } from "./billing-lifecycle.js";

const testUrl = process.env.HOSTED_TEST_DATABASE_URL;
(testUrl ? describe : describe.skip)("billing lifecycle notices (restricted-role synthetic households)", () => {
  let db: Database;
  const householdIds: string[] = [], userIds: string[] = [];
  const env = { DEPLOYMENT_MODE: "shared", BILLING_LIFECYCLE_NOTICES_ENABLED: true, RETENTION_RECOVERY_POLICY_ENABLED: false, DEMO_MODE: false, PUBLIC_APP_URL: "https://app.test" } as Env;
  const sent: { to: string; subject: string; text: string; messageId: string }[] = [];
  const send = async (_env: Env, input: typeof sent[number]) => { sent.push(input); };
  const run = (options: Parameters<typeof runBillingLifecycle>[2]) => runBillingLifecycle(db, env, { ...options, householdIds });
  beforeAll(() => { db = createDb(testUrl!); });
  afterAll(async () => {
    if (!db) return;
    await withSystemContext(db, async (tx) => {
      if (householdIds.length) await tx.delete(households).where(inArray(households.id, householdIds));
      if (userIds.length) await tx.delete(users).where(inArray(users.id, userIds));
    });
    await closeDb(db);
  });
  async function fixture(status: "past_due" | "trialing") {
    return withSystemContext(db, async (tx) => {
      const [household] = await tx.insert(households).values({ name: "Synthetic lifecycle", timezone: "America/Chicago" }).returning(); householdIds.push(household.id);
      const [owner] = await tx.insert(users).values({ username: randomUUID(), email: `${randomUUID()}@example.test` }).returning(); userIds.push(owner.id);
      const [revoked] = await tx.insert(users).values({ username: randomUUID(), email: `${randomUUID()}@example.test` }).returning(); userIds.push(revoked.id);
      await tx.insert(householdMembers).values([{ householdId: household.id, userId: owner.id, role: "owner" }, { householdId: household.id, userId: revoked.id, role: "owner", accessRevokedAt: new Date() }]);
      const [sub] = await tx.insert(householdSubscriptions).values({ householdId: household.id, modulesEntitled: '["core"]', stripeSubscriptionId: `sub_${randomUUID()}`, status, pastDueSince: status === "past_due" ? new Date("2027-01-01T00:00:00Z") : null, trialEndsAt: status === "trialing" ? new Date("2027-01-04T00:00:00Z") : null, currentPeriodEnd: new Date("2027-02-01T00:00:00Z") }).returning();
      return { household, owner, revoked, sub };
    });
  }
  it("notifies current owners once per failure, preserves the 72-hour cutoff, and sends recovery for the same household", async () => {
    const f = await fixture("past_due");
    const options = { now: new Date("2027-01-01T01:00:00Z"), send };
    await Promise.all([run(options), run(options)]);
    const failures = sent.filter((m) => m.to === f.owner.email && m.subject.includes("payment failed"));
    expect(failures).toHaveLength(1);
    expect(failures[0].text).toContain("eight times over two weeks");
    expect(failures[0].text).toContain("72-hour");
    expect(sent.filter((m) => m.to === f.revoked.email)).toHaveLength(0);
    await run({ now: new Date("2027-01-04T00:00:00Z"), send });
    const [saved] = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.id, f.sub.id)));
    expect(saved.readOnlySince?.toISOString()).toBe("2027-01-04T00:00:00.000Z");
    await run({ now: new Date("2027-01-05T00:00:00Z"), send });
    expect(sent.filter((m) => m.to === f.owner.email && m.subject.includes("read-only"))).toHaveLength(1);
    await withSystemContext(db, (tx) => tx.update(householdSubscriptions).set({ status: "active", pastDueSince: null }).where(eq(householdSubscriptions.id, f.sub.id)));
    await run({ now: new Date("2027-01-05T01:00:00Z"), send });
    expect(sent.filter((m) => m.to === f.owner.email && m.subject.includes("payment recovered"))).toHaveLength(1);
    const [restored] = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.id, f.sub.id)));
    expect(restored.householdId).toBe(f.household.id); expect(restored.readOnlySince).toBeNull();
  });
  it("warns before beta expiry without a deletion promise, then retains an unchanged read-only start", async () => {
    const f = await fixture("trialing");
    await withSystemContext(db, (tx) => tx.insert(billingBetaAdmissions).values({ householdId: f.household.id, codeHash: "a".repeat(64), approvedEmailHash: "b".repeat(64), expiresAt: new Date("2027-01-01"), trialEndsAt: f.sub.trialEndsAt }));
    await run({ now: new Date("2027-01-02T00:00:00Z"), send });
    const warning = sent.find((m) => m.to === f.owner.email && m.subject.includes("ends soon"));
    expect(warning?.text).toContain("without billing, even if a card is attached");
    await run({ now: new Date("2027-01-06T00:00:00Z"), send });
    const [saved] = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.id, f.sub.id)));
    expect(saved.readOnlySince).toEqual(f.sub.trialEndsAt);
    const plan = billingLifecyclePlan(saved, null, "UTC", new Date("2027-04-01T00:00:00Z"), false);
    expect(plan.notices.map((n) => n.kind)).not.toContain("recovery_ending");
    expect(plan.notices.every((n) => !n.text.includes("delete"))).toBe(true);
  });
  it("does not mark an SMTP failure delivered and safely retries it", async () => {
    const f = await fixture("past_due");
    const now = new Date("2027-01-01T00:01:00Z");
    await expect(run({ now, send: async () => { throw new Error("synthetic SMTP failure"); } })).rejects.toThrow();
    const rows = await withSystemContext(db, (tx) => tx.select().from(billingLifecycleNotices).where(eq(billingLifecycleNotices.householdId, f.household.id)));
    expect(rows.filter((r) => r.sentAt)).toHaveLength(0);
    await run({ now, send });
    expect(sent.filter((m) => m.to === f.owner.email && m.subject.includes("payment failed"))).toHaveLength(1);
  });
});
