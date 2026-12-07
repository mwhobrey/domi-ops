import type Stripe from "stripe";
import { subscriptionAllowsWork } from "@domi-ops/config";

export function stripeSubscriptionState(sub: Stripe.Subscription, existing?: { status: string; pastDueSince: Date | null; readOnlySince?: Date | null }, failureAt?: Date) {
  // Starter has one recurring item. Mixed intervals must not shorten an existing paid period.
  const ends = sub.items.data.map((item) => item.current_period_end).filter(Number.isFinite);
  const now = new Date();
  const previousFailure = existing?.status === "past_due" ? existing.pastDueSince : null;
  const pastDueSince = sub.status !== "past_due" ? null : previousFailure && failureAt
    ? new Date(Math.min(previousFailure.getTime(), failureAt.getTime())) : previousFailure ?? failureAt ?? now;
  const state = {
    status: sub.status === "active" ? "active" as const
      : sub.status === "trialing" ? "trialing" as const
      : sub.status === "past_due" ? "past_due" as const : "canceled" as const,
    trialEndsAt: sub.trial_end ? new Date(sub.trial_end * 1000) : null,
    currentPeriodEnd: ends.length ? new Date(Math.max(...ends) * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    scheduledCancelAt: sub.cancel_at ? new Date(sub.cancel_at * 1000) : null,
    pastDueSince,
    provider: "stripe" as const,
    sourceUpdatedAt: new Date(),
  };
  const effectiveReadOnlySince = subscriptionAllowsWork(state, now) ? null
    : state.status === "trialing" ? state.trialEndsAt
    : state.status === "past_due" && pastDueSince ? new Date(pastDueSince.getTime() + 72 * 3600000)
    : state.status === "canceled" && sub.ended_at ? new Date(sub.ended_at * 1000)
    : existing?.readOnlySince ?? state.currentPeriodEnd ?? now;
  // Exhausting Stripe retries does not start a second recovery window after grace.
  const priorCutoff = existing?.readOnlySince ?? (existing?.status === "past_due" && existing.pastDueSince
    ? new Date(existing.pastDueSince.getTime() + 72 * 3600000) : null);
  const readOnlySince = effectiveReadOnlySince && priorCutoff && priorCutoff <= now
    ? new Date(Math.min(priorCutoff.getTime(), effectiveReadOnlySince.getTime())) : effectiveReadOnlySince;
  return { ...state, readOnlySince };
}
