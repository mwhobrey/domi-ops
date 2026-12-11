import type Stripe from "stripe";
import { and, eq, isNull, isNotNull, ne } from "drizzle-orm";
import type { Env } from "@domi-ops/config";
import { billingBetaAdmissions, billingKeepIntents, householdMembers, householdSubscriptions, getBaseDb, withSystemContext, type Database } from "@domi-ops/db";
import { BetaAdmissionError, lockBillingCustomer, protectBetaSubscription } from "./founding-beta.js";
import { assertStarterPrice, extendedBetaEnd, scheduleBetaEnd, STARTER_PRICES, type StarterPlan } from "./founding-beta-policy.js";
import { stripeSubscriptionState } from "./stripe-subscription.js";

function keepPreview(quote: typeof billingKeepIntents.$inferSelect) {
  return { id: quote.id, plan: quote.plan as StarterPlan, amount: quote.amount, currency: quote.currency, firstChargeAt: quote.firstChargeAt.toISOString(), chargeAtCheckout: quote.mode === "subscription", expiresAt: quote.expiresAt.toISOString() };
}

async function ownerSubscription(db: Database, householdId: string, ownerUserId: string) {
  const [member] = await db.select().from(householdMembers).where(and(eq(householdMembers.householdId, householdId), eq(householdMembers.userId, ownerUserId), eq(householdMembers.role, "owner"), isNull(householdMembers.accessRevokedAt))).limit(1);
  if (!member) throw new BetaAdmissionError("owner_required", 409);
  const [subscription] = await db.select().from(householdSubscriptions).where(eq(householdSubscriptions.householdId, householdId)).limit(1);
  const [admission] = await db.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.householdId, householdId)).limit(1);
  if (!admission || subscription?.provider !== "stripe" || !subscription.stripeCustomerId || !subscription.stripeSubscriptionId) throw new BetaAdmissionError("beta_subscription_required", 409);
  return { subscription, admission };
}

export async function quoteKeepHousehold(db: Database, env: Env, stripe: Stripe, input: { householdId: string; ownerUserId: string; plan: StarterPlan }) {
  const base = getBaseDb(db);
  const { subscription, admission } = await withSystemContext(base, (tx) => ownerSubscription(tx, input.householdId, input.ownerUserId));
  const current = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId!);
  const continuingBeta = !admission.convertedAt && current.status === "trialing" && current.trial_end != null && current.trial_end * 1000 > Date.now();
  if (!continuingBeta && current.status !== "canceled") throw new BetaAdmissionError("manage_existing_subscription", 409);
  if (continuingBeta && (current.cancel_at !== current.trial_end || current.trial_end! * 1000 !== admission.trialEndsAt?.getTime())) throw new BetaAdmissionError("beta_reconciliation_required", 409);
  const priceId = input.plan === "annual" ? env.STRIPE_PRICE_STARTER_ANNUAL : env.STRIPE_PRICE_STARTER_MONTHLY;
  if (!priceId) throw new BetaAdmissionError("price_unavailable", 503);
  assertStarterPrice(await stripe.prices.retrieve(priceId), input.plan);
  const [pending] = await withSystemContext(base, (tx) => tx.select().from(billingKeepIntents).where(and(eq(billingKeepIntents.householdId, input.householdId), eq(billingKeepIntents.priorSubscriptionId, current.id), isNotNull(billingKeepIntents.confirmedAt), isNull(billingKeepIntents.completedAt), eq(billingKeepIntents.needsReview, false))).limit(1));
  if (pending) {
    const datesChanged = pending.mode === "setup" && (!continuingBeta || pending.firstChargeAt.getTime() !== current.trial_end! * 1000);
    const previous = pending.stripeSessionId ? await stripe.checkout.sessions.retrieve(pending.stripeSessionId) : null;
    if (datesChanged || previous?.status === "expired") {
      await withSystemContext(base, (tx) => tx.update(billingKeepIntents).set({ needsReview: true }).where(eq(billingKeepIntents.id, pending.id)));
    } else {
      if (!pending.stripeSessionId && pending.createdAt.getTime() + 86400000 <= Date.now()) throw new BetaAdmissionError("keep_reconciliation_required", 409);
      return keepPreview(pending);
    }
  }
  const [quote] = await withSystemContext(base, (tx) => tx.insert(billingKeepIntents).values({
    householdId: input.householdId, ownerUserId: input.ownerUserId,
    priorSubscriptionId: current.id, plan: input.plan, priceId,
    amount: STARTER_PRICES[input.plan], currency: "usd",
    firstChargeAt: continuingBeta ? new Date(current.trial_end! * 1000) : new Date(),
    mode: continuingBeta ? "setup" : "subscription", expiresAt: new Date(Date.now() + 15 * 60000),
  }).returning());
  return keepPreview(quote);
}

export async function confirmKeepHousehold(db: Database, env: Env, stripe: Stripe, input: { householdId: string; ownerUserId: string; quoteId: string }) {
  const base = getBaseDb(db);
  const { quote, subscription } = await withSystemContext(base, async (tx) => {
    const initial = await ownerSubscription(tx, input.householdId, input.ownerUserId);
    await lockBillingCustomer(tx, initial.subscription.stripeCustomerId!);
    // A completed webhook may have replaced the subscription while this lock waited.
    const { subscription } = await ownerSubscription(tx, input.householdId, input.ownerUserId);
    const [quote] = await tx.select().from(billingKeepIntents).where(and(eq(billingKeepIntents.id, input.quoteId), eq(billingKeepIntents.householdId, input.householdId), eq(billingKeepIntents.ownerUserId, input.ownerUserId))).for("update");
    if (!quote || quote.needsReview || quote.completedAt || quote.priorSubscriptionId !== subscription.stripeSubscriptionId) throw new BetaAdmissionError("keep_review_required", 409);
    if (!quote.confirmedAt && quote.expiresAt.getTime() <= Date.now()) throw new BetaAdmissionError("keep_quote_expired", 409);
    const [pending] = await tx.select().from(billingKeepIntents).where(and(eq(billingKeepIntents.householdId, input.householdId), eq(billingKeepIntents.priorSubscriptionId, quote.priorSubscriptionId), ne(billingKeepIntents.id, quote.id), isNotNull(billingKeepIntents.confirmedAt), isNull(billingKeepIntents.completedAt), eq(billingKeepIntents.needsReview, false))).limit(1);
    if (pending?.confirmedAt) throw new BetaAdmissionError("keep_checkout_already_started", 409);
    if (!quote.confirmedAt) await tx.update(billingKeepIntents).set({ confirmedAt: new Date() }).where(eq(billingKeepIntents.id, quote.id));
    return { quote, subscription };
  });
  if (quote.stripeSessionId) {
    const previous = await stripe.checkout.sessions.retrieve(quote.stripeSessionId);
    if (previous.status === "open" && previous.url) return previous.url;
    if (previous.status === "complete") return new URL("/settings?keep=processing", env.PUBLIC_APP_URL).toString();
    if (previous.status === "expired") await withSystemContext(base, (tx) => tx.update(billingKeepIntents).set({ needsReview: true }).where(eq(billingKeepIntents.id, quote.id)));
    throw new BetaAdmissionError("keep_review_required", 409);
  }
  // Replaying an uncertain create after Stripe's idempotency window could create a
  // second subscription, so leave old attempts for explicit reconciliation.
  if (quote.createdAt.getTime() + 86400000 <= Date.now()) throw new BetaAdmissionError("keep_reconciliation_required", 409);
  const current = await stripe.subscriptions.retrieve(quote.priorSubscriptionId);
  if ((quote.mode === "setup" && (current.status !== "trialing" || current.trial_end! * 1000 !== quote.firstChargeAt.getTime() || current.trial_end! * 1000 <= Date.now())) ||
      (quote.mode === "subscription" && current.status !== "canceled")) {
    await withSystemContext(base, (tx) => tx.update(billingKeepIntents).set({ needsReview: true }).where(eq(billingKeepIntents.id, quote.id)));
    throw new BetaAdmissionError("keep_review_required", 409);
  }
  assertStarterPrice(await stripe.prices.retrieve(quote.priceId), quote.plan as StarterPlan);
  const shared: Stripe.Checkout.SessionCreateParams = {
    mode: quote.mode as "setup" | "subscription", customer: subscription.stripeCustomerId!,
    managed_payments: { enabled: false },
    client_reference_id: input.ownerUserId, allowed_payment_method_types: ["card"],
    metadata: { domiKeepIntentId: quote.id },
    success_url: new URL("/settings?keep=processing", env.PUBLIC_APP_URL).toString(),
    cancel_url: new URL("/settings?keep=canceled", env.PUBLIC_APP_URL).toString(),
  };
  const session = await stripe.checkout.sessions.create(quote.mode === "setup" ? {
    ...shared, currency: "usd", setup_intent_data: { metadata: { domiKeepIntentId: quote.id } },
  } : {
    ...shared, line_items: [{ price: quote.priceId, quantity: 1 }], payment_method_collection: "always", allow_promotion_codes: false,
    subscription_data: { metadata: { domiKeepIntentId: quote.id } },
  }, { idempotencyKey: `domi-keep-checkout:${quote.id}` });
  await withSystemContext(base, (tx) => tx.update(billingKeepIntents).set({ stripeSessionId: session.id }).where(eq(billingKeepIntents.id, quote.id)));
  if (!session.url) throw new BetaAdmissionError("checkout_unavailable", 503);
  return session.url;
}

/** Returns null when the original quote can no longer be honored without new consent. */
export async function completeKeepSetup(db: Database, stripe: Stripe, session: Stripe.Checkout.Session) {
  const keepId = session.metadata?.domiKeepIntentId;
  if (!keepId || session.mode !== "setup" || session.status !== "complete") return null;
  const [keep] = await db.select().from(billingKeepIntents).where(eq(billingKeepIntents.id, keepId));
  if (!keep?.confirmedAt || keep.mode !== "setup" || session.client_reference_id !== keep.ownerUserId || (keep.stripeSessionId && keep.stripeSessionId !== session.id)) throw new BetaAdmissionError("keep_identity_mismatch", 409);
  if (keep.needsReview) return null;
  const { subscription } = await ownerSubscription(db, keep.householdId, keep.ownerUserId);
  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (customerId !== subscription.stripeCustomerId || subscription.stripeSubscriptionId !== keep.priorSubscriptionId) throw new BetaAdmissionError("keep_identity_mismatch", 409);
  await lockBillingCustomer(db, customerId!);
  const current = await stripe.subscriptions.retrieve(keep.priorSubscriptionId);
  if (keep.completedAt) return { householdId: keep.householdId, customerId: customerId!, subscription: current };
  if (current.status !== "trialing" || current.trial_end! * 1000 !== keep.firstChargeAt.getTime() || current.trial_end! * 1000 <= Date.now()) {
    await db.update(billingKeepIntents).set({ needsReview: true }).where(eq(billingKeepIntents.id, keep.id));
    return null;
  }
  const setupId = typeof session.setup_intent === "string" ? session.setup_intent : session.setup_intent?.id;
  if (!setupId) throw new BetaAdmissionError("keep_payment_method_missing", 409);
  const setup = await stripe.setupIntents.retrieve(setupId);
  const setupCustomer = typeof setup.customer === "string" ? setup.customer : setup.customer?.id;
  const paymentMethod = typeof setup.payment_method === "string" ? setup.payment_method : setup.payment_method?.id;
  if (setup.status !== "succeeded" || setupCustomer !== customerId || !paymentMethod) throw new BetaAdmissionError("keep_payment_method_missing", 409);
  await stripe.customers.update(customerId!, { invoice_settings: { default_payment_method: paymentMethod } }, { idempotencyKey: `domi-keep-customer:${keep.id}` });
  const updated = await stripe.subscriptions.update(current.id, {
    cancel_at: "", trial_end: current.trial_end!,
    default_payment_method: paymentMethod, items: [{ id: current.items.data[0].id, price: keep.priceId }],
    proration_behavior: "none", metadata: { ...current.metadata, domiKeepIntentId: keep.id },
  }, { idempotencyKey: `domi-keep-subscription:${keep.id}` });
  if (updated.status !== "trialing" || updated.cancel_at || updated.trial_end! * 1000 !== keep.firstChargeAt.getTime()) throw new BetaAdmissionError("keep_provider_confirmation_required", 409);
  await db.update(billingBetaAdmissions).set({ convertedAt: new Date() }).where(eq(billingBetaAdmissions.householdId, keep.householdId));
  await db.update(billingKeepIntents).set({ stripeSessionId: session.id, completedAt: new Date() }).where(eq(billingKeepIntents.id, keep.id));
  return { householdId: keep.householdId, customerId: customerId!, subscription: updated };
}

export async function validateKeepPaidSession(db: Database, session: Stripe.Checkout.Session, subscription: Stripe.Subscription) {
  const keepId = session.metadata?.domiKeepIntentId;
  if (!keepId) return;
  const [keep] = await db.select().from(billingKeepIntents).where(eq(billingKeepIntents.id, keepId));
  if (!keep?.confirmedAt || keep.mode !== "subscription" || keep.ownerUserId !== session.client_reference_id || (keep.stripeSessionId && keep.stripeSessionId !== session.id) ||
      subscription.trial_end || subscription.items.data.length !== 1 || subscription.items.data[0].price.id !== keep.priceId) throw new BetaAdmissionError("keep_payment_mismatch", 409);
  if (!keep.completedAt && (session.payment_status !== "paid" || subscription.status !== "active")) throw new BetaAdmissionError("keep_payment_pending", 409);
  const { subscription: previous } = await ownerSubscription(db, keep.householdId, keep.ownerUserId);
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  if (previous.stripeCustomerId !== customerId || (previous.stripeSubscriptionId !== keep.priorSubscriptionId && previous.stripeSubscriptionId !== subscription.id)) throw new BetaAdmissionError("keep_identity_mismatch", 409);
}

export async function recordKeepPaidCompletion(db: Database, session: Stripe.Checkout.Session, householdId: string) {
  const keepId = session.metadata?.domiKeepIntentId;
  if (!keepId) return;
  await db.update(billingKeepIntents).set({ stripeSessionId: session.id, completedAt: new Date() }).where(and(eq(billingKeepIntents.id, keepId), eq(billingKeepIntents.householdId, householdId)));
  await db.update(billingBetaAdmissions).set({ convertedAt: new Date() }).where(eq(billingBetaAdmissions.householdId, householdId));
}

export async function extendBetaForFeedback(db: Database, stripe: Stripe, householdId: string, feedbackCompletedAt: Date) {
  return withSystemContext(getBaseDb(db), async (tx) => {
    const [subscription] = await tx.select().from(householdSubscriptions).where(eq(householdSubscriptions.householdId, householdId));
    if (!subscription?.stripeCustomerId || !subscription.stripeSubscriptionId) throw new BetaAdmissionError("beta_subscription_required", 409);
    await lockBillingCustomer(tx, subscription.stripeCustomerId);
    const [admission] = await tx.select().from(billingBetaAdmissions).where(eq(billingBetaAdmissions.householdId, householdId)).for("update");
    if (!admission?.trialStartedAt || !Number.isFinite(feedbackCompletedAt.getTime()) || feedbackCompletedAt > new Date() || feedbackCompletedAt < admission.trialStartedAt) throw new BetaAdmissionError("feedback_extension_not_eligible", 409);
    const current = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);
    if (current.status !== "trialing") throw new BetaAdmissionError("feedback_extension_requires_review", 409);
    const end = extendedBetaEnd(admission.trialStartedAt);
    if (admission.feedbackCompletedAt) return { alreadyExtended: true, trialEndsAt: current.trial_end ? new Date(current.trial_end * 1000).toISOString() : null, scheduledCancelAt: current.cancel_at ? new Date(current.cancel_at * 1000).toISOString() : null };
    if (current.metadata.domiBetaFeedbackCompletedAt) {
      await protectBetaSubscription(tx, stripe, current);
      return { trialEndsAt: end.toISOString(), scheduledCancelAt: end.toISOString() };
    }
    // A changed charge date needs fresh owner consent; feedback restores no-charge expiry.
    const updated = await scheduleBetaEnd(stripe, current, admission.id, end, feedbackCompletedAt);
    await tx.update(billingBetaAdmissions).set({ trialEndsAt: end, feedbackCompletedAt: admission.feedbackCompletedAt ?? feedbackCompletedAt, convertedAt: null }).where(eq(billingBetaAdmissions.id, admission.id));
    await tx.update(billingKeepIntents).set({ needsReview: true }).where(and(eq(billingKeepIntents.householdId, householdId), isNull(billingKeepIntents.completedAt)));
    await tx.update(householdSubscriptions).set({ ...stripeSubscriptionState(updated, subscription), updatedAt: new Date() }).where(eq(householdSubscriptions.id, subscription.id));
    return { trialEndsAt: end.toISOString(), scheduledCancelAt: end.toISOString() };
  });
}
