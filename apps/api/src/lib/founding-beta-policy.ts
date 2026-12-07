import { createHash, randomBytes } from "node:crypto";
import type Stripe from "stripe";

export const FOUNDING_BETA_DAYS = 60;
export const STARTER_PRICES = { monthly: 1200, annual: 12000 } as const;
export type StarterPlan = keyof typeof STARTER_PRICES;

export function betaCodeHash(code: string): string {
  return createHash("sha256").update(code.trim()).digest("hex");
}

export function betaEmailHash(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function generateBetaCode(): string {
  return `DO-BETA-${randomBytes(24).toString("base64url")}`;
}

export function extendedBetaEnd(start: Date): Date {
  const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 7, 0)).getUTCDate();
  const end = new Date(start);
  end.setUTCDate(1);
  end.setUTCMonth(start.getUTCMonth() + 6);
  end.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return end;
}

export function assertStarterPrice(price: Stripe.Price, plan: StarterPlan): void {
  if (!price.active || price.currency !== "usd" || price.unit_amount !== STARTER_PRICES[plan] ||
      price.recurring?.interval !== (plan === "monthly" ? "month" : "year") || price.recurring.interval_count !== 1) {
    throw new Error("The configured household price does not match the published plan");
  }
}

export function betaCheckoutParameters(admissionId: string, intentId: string): Pick<Stripe.Checkout.SessionCreateParams, "payment_method_collection" | "allow_promotion_codes" | "subscription_data" | "metadata"> {
  return {
    payment_method_collection: "if_required",
    allow_promotion_codes: false,
    metadata: { domiBetaAdmissionId: admissionId, domiCheckoutIntentId: intentId },
    subscription_data: {
      trial_period_days: FOUNDING_BETA_DAYS,
      trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
      metadata: { domiBetaAdmissionId: admissionId, domiCheckoutIntentId: intentId },
    },
  };
}

export async function scheduleBetaEnd(stripe: Stripe, subscription: Stripe.Subscription, admissionId: string, endsAt: Date, feedbackCompletedAt?: Date): Promise<Stripe.Subscription> {
  if (subscription.status === "canceled") return subscription;
  if (subscription.status !== "trialing") throw new Error("Beta subscription must be trialing or already canceled");
  const end = Math.floor(endsAt.getTime() / 1000);
  if (subscription.trial_end === end && subscription.cancel_at === end && !subscription.cancel_at_period_end && (!feedbackCompletedAt || (!subscription.metadata?.domiKeepIntentId && subscription.metadata.domiBetaFeedbackCompletedAt === feedbackCompletedAt.toISOString()))) return subscription;
  const updated = await stripe.subscriptions.update(subscription.id, {
    trial_end: end, cancel_at: end, cancel_at_period_end: false, proration_behavior: "none",
    trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
    ...(feedbackCompletedAt ? { metadata: { domiKeepIntentId: "", domiBetaFeedbackCompletedAt: feedbackCompletedAt.toISOString() } } : {}),
  }, { idempotencyKey: `domi-beta-end:${admissionId}:${end}${feedbackCompletedAt ? ":feedback" : ""}` });
  if (updated.trial_end !== end || updated.cancel_at !== end || updated.cancel_at_period_end || (feedbackCompletedAt && (updated.metadata?.domiKeepIntentId || updated.metadata?.domiBetaFeedbackCompletedAt !== feedbackCompletedAt.toISOString()))) throw new Error("Stripe did not confirm both beta end dates");
  return updated;
}
