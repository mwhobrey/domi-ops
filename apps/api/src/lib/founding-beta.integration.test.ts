import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Stripe from "stripe";
import { Hono } from "hono";
import { eq, inArray, sql } from "drizzle-orm";
import type { Env } from "@domi-ops/config";
import { billingBetaAdmissions, billingCheckoutIntents, billingKeepIntents, closeDb, createDb, createScopedDb, driveObjects, householdMembers, households, householdSubscriptions, stripeEvents, users, withHouseholdContext, withSystemContext, type Database } from "@domi-ops/db";
import type { AppVariables } from "../middleware/auth.js";
import { billingRoutes } from "../routes/billing.js";
import { createTenantMiddleware } from "../middleware/tenant.js";
import { betaCodeHash, betaEmailHash, extendedBetaEnd } from "./founding-beta-policy.js";
import { createBetaCheckout, lockBillingCustomer, protectBetaSubscription, redeemBetaAdmission } from "./founding-beta.js";
import { completeKeepSetup, confirmKeepHousehold, extendBetaForFeedback, quoteKeepHousehold, validateKeepPaidSession } from "./founding-beta-keep.js";

const testUrl = process.env.HOSTED_TEST_DATABASE_URL;
(testUrl ? describe : describe.skip)("founding beta restricted-role persistence (synthetic Stripe)", () => {
  let db: Database;
  const admissionIds: string[] = [], householdIds: string[] = [], userIds: string[] = [];
  const eventIds: string[] = [];
  const sessions = new Map<string, Stripe.Checkout.Session>();
  const subscriptions = new Map<string, Stripe.Subscription>();
  const parameters: Stripe.Checkout.SessionCreateParams[] = [];
  const updates: Stripe.SubscriptionUpdateParams[] = [];
  let providerCalls = 0;
  const env = { DEPLOYMENT_MODE: "shared", FOUNDING_BETA_ENABLED: true, STRIPE_SECRET_KEY: "sk_test_synthetic", STRIPE_WEBHOOK_SECRET: "whsec_synthetic", SESSION_SECRET: "synthetic-32-character-session-secret", PUBLIC_APP_URL: "https://app.test", PUBLIC_MARKETING_URL: "https://www.test", STRIPE_PRICE_STARTER_MONTHLY: "price_monthly", STRIPE_PRICE_STARTER_ANNUAL: "price_annual" } as Env;
  const stripe = {
    webhooks: new Stripe("sk_test_synthetic").webhooks,
    prices: { retrieve: async (id: string) => { providerCalls++; return { id, active: true, currency: "usd", unit_amount: id === "price_annual" ? 12000 : 1200, recurring: { interval: id === "price_annual" ? "year" : "month", interval_count: 1 } }; } },
    customers: {
      create: async (_params: unknown, options: { idempotencyKey: string }) => { providerCalls++; return { id: `cus_${options.idempotencyKey}` }; },
      update: async () => ({}),
    },
    checkout: { sessions: {
      retrieve: async (id: string) => [...sessions.values()].find((s) => s.id === id)!,
      create: async (params: Stripe.Checkout.SessionCreateParams, options: { idempotencyKey: string }) => {
        providerCalls++;
        parameters.push(params);
        // This uses another DB connection, so a surrounding uncommitted intent fails.
        if (options.idempotencyKey.startsWith("domi-beta-checkout:")) {
          const intentId = options.idempotencyKey.slice("domi-beta-checkout:".length);
          expect(await withSystemContext(db, (tx) => tx.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.id, intentId)))).toHaveLength(1);
        }
        if (!sessions.has(options.idempotencyKey)) sessions.set(options.idempotencyKey, { id: `cs_${randomUUID()}`, status: "open", url: "https://checkout.test/fixture", customer: params.customer, mode: params.mode, client_reference_id: params.client_reference_id, metadata: params.metadata } as Stripe.Checkout.Session);
        return sessions.get(options.idempotencyKey)!;
      },
    } },
    subscriptions: {
      retrieve: async (id: string) => subscriptions.get(id)!,
      cancel: async (id: string) => { const sub = subscriptions.get(id)!; sub.status = "canceled"; return sub; },
      update: async (id: string, params: Stripe.SubscriptionUpdateParams) => {
        if (params.cancel_at !== undefined && params.cancel_at_period_end !== undefined) throw new Error("Stripe cancellation parameters are mutually exclusive");
        updates.push(params);
        const sub = subscriptions.get(id)!;
        if (typeof params.trial_end === "number") sub.trial_end = params.trial_end;
        if (typeof params.cancel_at_period_end === "boolean") sub.cancel_at_period_end = params.cancel_at_period_end;
        if (params.cancel_at === "") sub.cancel_at = null;
        else if (typeof params.cancel_at === "number") { sub.cancel_at = params.cancel_at; sub.cancel_at_period_end = false; }
        if (params.metadata) sub.metadata = { ...sub.metadata, ...params.metadata } as Stripe.Metadata;
        if (params.items?.[0]?.price) sub.items.data[0].price.id = params.items[0].price;
        return sub;
      },
    },
    setupIntents: { retrieve: async () => ({ status: "succeeded", customer: setupCustomer, payment_method: "pm_synthetic" }) },
  } as unknown as Stripe;
  let setupCustomer = "";
  beforeAll(() => { db = createDb(testUrl!); });
  afterAll(async () => {
    if (!db) return;
    await withSystemContext(db, async (tx) => {
      if (householdIds.length) await tx.delete(households).where(inArray(households.id, householdIds));
      if (userIds.length) await tx.delete(users).where(inArray(users.id, userIds));
      for (const id of admissionIds) await tx.delete(billingCheckoutIntents).where(eq(billingCheckoutIntents.principalKey, `beta:${id}`));
      if (admissionIds.length) await tx.delete(billingBetaAdmissions).where(inArray(billingBetaAdmissions.id, admissionIds));
      if (eventIds.length) await tx.delete(stripeEvents).where(inArray(stripeEvents.id, eventIds));
    });
    await closeDb(db);
  });
  async function admission(overrides: Partial<typeof billingBetaAdmissions.$inferInsert> = {}) {
    const code = `synthetic-${randomUUID()}`, email = `${randomUUID()}@example.test`;
    const [row] = await withSystemContext(db, (tx) => tx.insert(billingBetaAdmissions).values({ codeHash: betaCodeHash(code), approvedEmailHash: betaEmailHash(email), expiresAt: new Date(Date.now() + 86400000), ...overrides }).returning());
    admissionIds.push(row.id);
    return { row, code, email, principalKey: randomUUID() };
  }
  async function admittedHousehold() {
    const a = await admission();
    await createBetaCheckout(db, env, stripe, a);
    const [reserved] = await withSystemContext(db, (tx) => tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, a.row.id)));
    const [intent] = await withSystemContext(db, (tx) => tx.select().from(billingCheckoutIntents).where(eq(billingCheckoutIntents.id, reserved.checkoutIntentId!)));
    const start = Math.floor(Date.now() / 1000) - 3600;
    const sub = { id: `sub_${randomUUID()}`, customer: intent.stripeCustomerId!, status: "trialing", trial_start: start, trial_end: start + 60 * 86400, cancel_at: null, metadata: { domiBetaAdmissionId: a.row.id, domiCheckoutIntentId: intent.id }, items: { data: [{ id: "si_fixture", current_period_end: start + 60 * 86400, price: { id: "price_monthly" } }] } } as unknown as Stripe.Subscription;
    subscriptions.set(sub.id, sub);
    const identity = await withSystemContext(db, async (tx) => {
      await protectBetaSubscription(tx, stripe, sub);
      const [household] = await tx.insert(households).values({ name: "Synthetic beta" }).returning(); householdIds.push(household.id);
      const [user] = await tx.insert(users).values({ username: `beta-${randomUUID()}`, email: a.email }).returning(); userIds.push(user.id);
      await tx.insert(householdMembers).values({ householdId: household.id, userId: user.id, role: "owner" });
      await tx.insert(householdSubscriptions).values({ householdId: household.id, modulesEntitled: '["core"]', stripeCustomerId: intent.stripeCustomerId, stripeSubscriptionId: sub.id, status: "trialing", trialEndsAt: new Date(sub.trial_end! * 1000), scheduledCancelAt: new Date(sub.cancel_at! * 1000) });
      await redeemBetaAdmission(tx, { customer_details: { email: a.email } } as Stripe.Checkout.Session, sub, household.id);
      return { householdId: household.id, ownerUserId: user.id };
    });
    return { ...a, ...identity, sub };
  }
  it("rejects invalid, expired, used and wrong-email codes before any provider call", async () => {
    for (const a of [await admission({ expiresAt: new Date(0) }), await admission({ redeemedAt: new Date() })]) {
      const before = providerCalls;
      await expect(createBetaCheckout(db, env, stripe, a)).rejects.toMatchObject({ code: "invalid_beta_code" });
      expect(providerCalls).toBe(before);
    }
    const a = await admission(), before = providerCalls;
    await expect(createBetaCheckout(db, env, stripe, { ...a, email: "wrong@example.test" })).rejects.toMatchObject({ code: "invalid_beta_code" });
    await expect(createBetaCheckout(db, env, stripe, { ...a, code: "unknown" })).rejects.toMatchObject({ code: "invalid_beta_code" });
    expect(providerCalls).toBe(before);
  });
  it("reserves a code once, reuses Checkout on retries, and excludes card collection and coupons", async () => {
    const a = await admission();
    const before = sessions.size;
    await Promise.all([createBetaCheckout(db, env, stripe, a), createBetaCheckout(db, env, stripe, a)]);
    expect(sessions.size).toBe(before + 1);
    const params = parameters.at(-1)!;
    expect(params.payment_method_collection).toBe("if_required");
    expect(params.managed_payments).toEqual({ enabled: false });
    expect(params.allow_promotion_codes).toBe(false);
    expect(params.subscription_data?.trial_period_days).toBe(60);
    expect(params.subscription_data?.trial_settings?.end_behavior.missing_payment_method).toBe("cancel");
    expect(params.discounts).toBeUndefined();
    await expect(createBetaCheckout(db, env, stripe, { ...a, principalKey: "different-browser" })).rejects.toMatchObject({ code: "invalid_beta_code" });
  });
  it("protects both end dates with an attached card, rejects duplicate subscriptions, and extends both dates", async () => {
    const a = await admittedHousehold();
    a.sub.default_payment_method = "pm_later_attached";
    a.sub.cancel_at_period_end = true;
    expect(a.sub.cancel_at).toBe(a.sub.trial_end);
    const duplicate = { ...a.sub, id: `sub_${randomUUID()}` };
    subscriptions.set(duplicate.id, duplicate);
    expect(await withSystemContext(db, (tx) => protectBetaSubscription(tx, stripe, duplicate))).toBeNull();
    expect(duplicate.status).toBe("canceled");
    const result = await extendBetaForFeedback(db, stripe, a.householdId, new Date());
    const expected = extendedBetaEnd(new Date(a.sub.trial_start! * 1000)).toISOString();
    expect(result).toEqual({ trialEndsAt: expected, scheduledCancelAt: expected });
    expect(a.sub.cancel_at).toBe(a.sub.trial_end);
    expect(a.sub.cancel_at_period_end).toBe(false);
    expect(updates.at(-1)?.proration_behavior).toBe("none");
  });
  it("requires the owner and preserves the quoted charge date for explicit pre-expiry opt-in", async () => {
    const a = await admittedHousehold(); setupCustomer = a.sub.customer as string;
    await expect(quoteKeepHousehold(db, env, stripe, { ...a, ownerUserId: randomUUID(), plan: "annual" })).rejects.toMatchObject({ code: "owner_required" });
    const quote = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "annual" });
    expect(quote.amount).toBe(12000); expect(quote.chargeAtCheckout).toBe(false);
    await confirmKeepHousehold(db, env, stripe, { ...a, quoteId: quote.id });
    const params = parameters.at(-1)!;
    expect(params.mode).toBe("setup"); expect(params.subscription_data).toBeUndefined();
    expect(params.managed_payments).toEqual({ enabled: false });
    const session = [...sessions.values()].find((s) => s.metadata?.domiKeepIntentId === quote.id)!;
    session.status = "complete"; session.setup_intent = "seti_synthetic";
    const before = a.sub.trial_end;
    await withSystemContext(db, (tx) => completeKeepSetup(tx, stripe, session));
    expect(a.sub.trial_end).toBe(before); expect(a.sub.cancel_at).toBeNull();
    expect(a.sub.items.data[0].price.id).toBe("price_annual");
    expect(await withSystemContext(db, (tx) => protectBetaSubscription(tx, stripe, a.sub))).toBe(a.sub);
    const [saved] = await withSystemContext(db, (tx) => tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, a.row.id)));
    expect(saved.householdId).toBe(a.householdId); expect(saved.convertedAt).not.toBeNull();
    await extendBetaForFeedback(db, stripe, a.householdId, new Date());
    expect(a.sub.cancel_at).toBe(a.sub.trial_end);
    expect(a.sub.metadata.domiKeepIntentId).toBeFalsy();
    const [extended] = await withSystemContext(db, (tx) => tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, a.row.id)));
    expect(extended.convertedAt).toBeNull();
    // A late duplicate of the old setup cannot clear the new cancellation.
    await withSystemContext(db, (tx) => completeKeepSetup(tx, stripe, session));
    expect(a.sub.cancel_at).toBe(a.sub.trial_end);
    await withSystemContext(db, (tx) => tx.update(billingBetaAdmissions).set({ feedbackCompletedAt: null, trialEndsAt: new Date(before! * 1000), convertedAt: saved.convertedAt }).where(eq(billingBetaAdmissions.id, a.row.id)));
    await withSystemContext(db, (tx) => protectBetaSubscription(tx, stripe, a.sub));
    const [reconciled] = await withSystemContext(db, (tx) => tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.id, a.row.id)));
    expect(reconciled.feedbackCompletedAt).not.toBeNull(); expect(reconciled.convertedAt).toBeNull();
    const newQuote = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "monthly" });
    await confirmKeepHousehold(db, env, stripe, { ...a, quoteId: newQuote.id });
    const newSession = [...sessions.values()].find((s) => s.metadata?.domiKeepIntentId === newQuote.id)!;
    newSession.status = "complete"; newSession.setup_intent = "seti_synthetic";
    await withSystemContext(db, (tx) => completeKeepSetup(tx, stripe, newSession));
    expect(a.sub.cancel_at).toBeNull();
    expect(await extendBetaForFeedback(db, stripe, a.householdId, new Date())).toMatchObject({ alreadyExtended: true, scheduledCancelAt: null });
    expect(a.sub.cancel_at).toBeNull();
  });
  it("requires fresh consent when a setup completes after its quoted trial expires", async () => {
    const a = await admittedHousehold();
    const quote = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "monthly" });
    await confirmKeepHousehold(db, env, stripe, { ...a, quoteId: quote.id });
    const session = [...sessions.values()].find((s) => s.metadata?.domiKeepIntentId === quote.id)!;
    session.status = "complete"; a.sub.status = "canceled";
    const before = updates.length;
    expect(await withSystemContext(db, (tx) => completeKeepSetup(tx, stripe, session))).toBeNull();
    expect(updates.length).toBe(before);
    const [saved] = await withSystemContext(db, (tx) => tx.select().from(billingKeepIntents).where(eq(billingKeepIntents.id, quote.id)));
    expect(saved.needsReview).toBe(true);
  });
  it("reactivates the recorded household without a new trial or parallel confirmed checkouts", async () => {
    const a = await admittedHousehold(); a.sub.status = "canceled";
    const quote = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "monthly" });
    const alternate = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "annual" });
    const results = await Promise.allSettled([confirmKeepHousehold(db, env, stripe, { ...a, quoteId: quote.id }), confirmKeepHousehold(db, env, stripe, { ...a, quoteId: alternate.id })]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const params = parameters.at(-1)!;
    expect(params.mode).toBe("subscription"); expect(params.customer).toBe(a.sub.customer);
    expect(params.managed_payments).toEqual({ enabled: false });
    expect(params.subscription_data?.trial_period_days).toBeUndefined(); expect(params.subscription_data?.trial_end).toBeUndefined();
    const session = [...sessions.values()].find((s) => s.metadata?.domiKeepIntentId === params.metadata?.domiKeepIntentId)!;
    session.payment_status = "paid";
    const paid = { ...a.sub, id: `sub_${randomUUID()}`, status: "active", trial_end: null, items: { data: [{ price: { id: params.line_items![0].price } }] } } as Stripe.Subscription;
    await expect(withSystemContext(db, (tx) => validateKeepPaidSession(tx, session, paid))).resolves.toBeUndefined();
    await expect(withSystemContext(db, (tx) => validateKeepPaidSession(tx, session, { ...paid, trial_end: 9999999999 }))).rejects.toMatchObject({ code: "keep_payment_mismatch" });
  });
  it("handles subscription-before-checkout and duplicate webhook deliveries with exactly one household", async () => {
    const a = await admission();
    const [user] = await withSystemContext(db, (tx) => tx.insert(users).values({ username: randomUUID(), email: a.email }).returning()); userIds.push(user.id);
    const scoped = createScopedDb(db);
    const app = new Hono<{ Variables: AppVariables }>();
    app.use("*", async (c, next) => { c.set("auth", null); c.set("userId", c.req.header("x-pending-user") === "fixture" ? user.id : null); await next(); });
    app.use("*", createTenantMiddleware(scoped, env));
    app.route("/api/billing", billingRoutes(scoped, env, () => stripe));
    const request = (origin: string) => app.request("/api/billing/beta/checkout", { method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded", "x-pending-user": "fixture" }, body: new URLSearchParams({ code: a.code, email: a.email }).toString() });
    const before = providerCalls;
    expect((await request("https://evil.test")).status).toBe(403); expect(providerCalls).toBe(before);
    expect((await request("https://www.test")).status).toBe(303);
    const params = parameters.at(-1)!;
    const start = Math.floor(Date.now() / 1000);
    const sub = { id: `sub_${randomUUID()}`, object: "subscription", customer: params.customer, status: "trialing", trial_start: start, trial_end: start + 60 * 86400, cancel_at: null, metadata: params.subscription_data!.metadata, items: { data: [{ id: "si_fixture", current_period_end: start + 60 * 86400, price: { id: "price_monthly" } }] } } as unknown as Stripe.Subscription;
    subscriptions.set(sub.id, sub);
    async function webhook(type: string, object: unknown, id = `evt_${randomUUID()}`) {
      eventIds.push(id);
      const payload = JSON.stringify({ id, type, created: start, data: { object } });
      return app.request("/api/billing/webhook", { method: "POST", body: payload, headers: { "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET! }) } });
    }
    expect((await webhook("customer.subscription.created", sub)).status).toBe(200);
    expect(sub.cancel_at).toBe(sub.trial_end);
    const session = [...sessions.values()].find((s) => s.metadata?.domiBetaAdmissionId === a.row.id)!;
    Object.assign(session, { status: "complete", subscription: sub.id, customer_details: { email: a.email } });
    const event = `evt_${randomUUID()}`;
    const results = await Promise.all([webhook("checkout.session.completed", session, event), webhook("checkout.session.completed", session, event), webhook("checkout.session.completed", session)]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    const rows = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.stripeCustomerId, sub.customer as string)));
    householdIds.push(...rows.map((r) => r.householdId));
    expect(rows).toHaveLength(1); expect(rows[0].scheduledCancelAt?.getTime()).toBe(sub.trial_end! * 1000);
    expect((await request("https://www.test")).status).toBe(400);
    // Expiry reads provider state, including a later attached card; it must not provision again.
    sub.default_payment_method = "pm_attached_later"; sub.status = "canceled"; sub.ended_at = sub.trial_end;
    expect((await webhook("customer.subscription.deleted", sub)).status).toBe(200);
    const [ended] = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.householdId, rows[0].householdId)));
    expect(ended.status).toBe("canceled"); expect(ended.householdId).toBe(rows[0].householdId);
    const householdId = ended.householdId;
    const beforeMembers = await withSystemContext(db, (tx) => tx.select().from(householdMembers).where(eq(householdMembers.householdId, householdId)));
    const [file] = await withHouseholdContext(db, householdId, (tx) => tx.insert(driveObjects).values({ householdId, title: "Private synthetic history", kind: "file", visibility: "private", createdByUserId: user.id, s3Key: `drive/${householdId}/preserved-fixture.txt`, byteSize: 16 }).returning());
    const quote = await quoteKeepHousehold(db, env, stripe, { householdId, ownerUserId: user.id, plan: "annual" });
    await confirmKeepHousehold(db, env, stripe, { householdId, ownerUserId: user.id, quoteId: quote.id });
    const paidSession = [...sessions.values()].find((s) => s.metadata?.domiKeepIntentId === quote.id)!;
    const paidSub = { ...sub, id: `sub_${randomUUID()}`, status: "active", trial_end: null, trial_start: null, ended_at: null, cancel_at: null, metadata: { domiKeepIntentId: quote.id }, items: { data: [{ id: "si_paid", current_period_end: start + 365 * 86400, price: { id: "price_annual" } }] } } as unknown as Stripe.Subscription;
    subscriptions.set(paidSub.id, paidSub);
    Object.assign(paidSession, { status: "complete", payment_status: "paid", subscription: paidSub.id, customer_details: { email: a.email } });
    expect((await webhook("checkout.session.completed", paidSession)).status).toBe(200);
    expect((await webhook("checkout.session.completed", paidSession)).status).toBe(200);
    const [restored] = await withSystemContext(db, (tx) => tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.householdId, householdId)));
    expect(restored).toMatchObject({ householdId, status: "active", stripeSubscriptionId: paidSub.id, trialEndsAt: null });
    expect(await withSystemContext(db, (tx) => tx.select().from(householdMembers).where(eq(householdMembers.householdId, householdId)))).toEqual(beforeMembers);
    expect(await withHouseholdContext(db, householdId, (tx) => tx.select().from(driveObjects).where(eq(driveObjects.id, file.id)))).toEqual([file]);
  });
  it("rechecks a stale quote after waiting for a concurrent paid subscription update", async () => {
    const a = await admittedHousehold(); a.sub.status = "canceled";
    const quote = await quoteKeepHousehold(db, env, stripe, { ...a, plan: "monthly" });
    let attempt!: Promise<string>;
    const customerId = a.sub.customer as string;
    await withSystemContext(db, async (tx) => {
      await lockBillingCustomer(tx, customerId);
      attempt = confirmKeepHousehold(db, env, stripe, { ...a, quoteId: quote.id });
      void attempt.catch(() => {});
      const lockKey = `billing:customer:${customerId}`;
      let waiting = false;
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        const rows = await tx.execute(sql`select 1 from pg_locks where locktype='advisory' and not granted
          and classid=((hashtextextended(${lockKey},0) >> 32) & 4294967295)::oid
          and objid=(hashtextextended(${lockKey},0) & 4294967295)::oid`);
        if (rows.length) { waiting = true; break; }
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      expect(waiting).toBe(true);
      await tx.update(householdSubscriptions).set({ status: "active", stripeSubscriptionId: `sub_${randomUUID()}` }).where(eq(householdSubscriptions.householdId, a.householdId));
    });
    const before = parameters.length;
    await expect(attempt).rejects.toMatchObject({ code: "keep_review_required" });
    expect(parameters.length).toBe(before);
  });
});
