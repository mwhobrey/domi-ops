import { afterEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { stripeSubscriptionState } from "./stripe-subscription.js";

afterEach(() => vi.useRealTimers());
function sub(status: string) {
  return { status, trial_end: null, cancel_at: null, ended_at: null, cancel_at_period_end: false, items: { data: [{ current_period_end: Date.parse("2027-02-01T00:00:00Z") / 1000 }] } } as unknown as Stripe.Subscription;
}

describe("Stripe subscription access chronology", () => {
  it("keeps the first failure clock through retries and accepts an earlier authoritative failure timestamp", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2027-01-05T00:00:00Z"));
    const first = new Date("2027-01-01T00:00:00Z");
    const retry = stripeSubscriptionState(sub("past_due"), { status: "past_due", pastDueSince: first }, new Date("2027-01-04T00:00:00Z"));
    expect(retry.pastDueSince).toEqual(first);
    expect(retry.readOnlySince?.toISOString()).toBe("2027-01-04T00:00:00.000Z");
    const outOfOrder = stripeSubscriptionState(sub("past_due"), { status: "past_due", pastDueSince: new Date("2027-01-02T00:00:00Z") }, first);
    expect(outOfOrder.pastDueSince).toEqual(first);
  });
  it("restores work on a successful retry without retaining a read-only cutoff", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2027-01-05T00:00:00Z"));
    const state = stripeSubscriptionState(sub("active"), { status: "past_due", pastDueSince: new Date("2027-01-01T00:00:00Z"), readOnlySince: new Date("2027-01-04T00:00:00Z") });
    expect(state.pastDueSince).toBeNull(); expect(state.readOnlySince).toBeNull();
  });
  it("uses effective subscription end rather than the earlier cancellation request", () => {
    const ended = Date.parse("2027-01-04T00:00:00Z");
    const state = stripeSubscriptionState({ ...sub("canceled"), canceled_at: ended / 1000 - 86400, ended_at: ended / 1000 });
    expect(state.readOnlySince?.getTime()).toBe(ended);
  });
  it("does not restart read-only recovery when Stripe cancels after exhausting retries", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2027-01-15T00:00:00Z"));
    const state = stripeSubscriptionState({ ...sub("canceled"), ended_at: Date.parse("2027-01-15T00:00:00Z") / 1000 }, { status: "past_due", pastDueSince: new Date("2027-01-01T00:00:00Z"), readOnlySince: null });
    expect(state.readOnlySince?.toISOString()).toBe("2027-01-04T00:00:00.000Z");
  });
});
