import { describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { assertStarterPrice, betaCheckoutParameters, betaCodeHash, betaEmailHash, extendedBetaEnd, generateBetaCode } from "./founding-beta-policy.js";

describe("founding beta admission policy", () => {
  it("refuses a changed amount, currency or billing interval before Checkout", () => {
    const price = { active: true, currency: "usd", unit_amount: 1200, recurring: { interval: "month", interval_count: 1 } } as Stripe.Price;
    expect(() => assertStarterPrice(price, "monthly")).not.toThrow();
    for (const changed of [{ ...price, unit_amount: 12000 }, { ...price, active: false }, { ...price, currency: "eur" }, { ...price, recurring: { ...price.recurring!, interval_count: 2 } }]) expect(() => assertStarterPrice(changed, "monthly")).toThrow();
    expect(() => assertStarterPrice({ ...price, unit_amount: 12000, recurring: { ...price.recurring!, interval: "year" } }, "annual")).not.toThrow();
  });
  it("keeps no-card beta terms separate from standard checkout and adds no coupon", () => {
    const params = betaCheckoutParameters("admission", "intent");
    expect(params.payment_method_collection).toBe("if_required");
    expect(params.subscription_data?.trial_period_days).toBe(60);
    expect(params.subscription_data?.trial_settings?.end_behavior.missing_payment_method).toBe("cancel");
    expect(params.allow_promotion_codes).toBe(false);
    expect(params).not.toHaveProperty("discounts");
  });
  it("extends to six calendar months total, clamping month ends while preserving the time", () => {
    expect(extendedBetaEnd(new Date("2026-08-31T16:42:00Z")).toISOString()).toBe("2027-02-28T16:42:00.000Z");
    expect(extendedBetaEnd(new Date("2027-08-31T16:42:00Z")).toISOString()).toBe("2028-02-29T16:42:00.000Z");
  });
  it("issues distinct bearer codes and normalizes only surrounding whitespace and email case", () => {
    const first = generateBetaCode(), second = generateBetaCode();
    expect(first).not.toBe(second);
    expect(betaCodeHash(` ${first} `)).toBe(betaCodeHash(first));
    expect(betaCodeHash(first)).not.toBe(first);
    expect(betaEmailHash(" Tester@Example.test ")).toBe(betaEmailHash("tester@example.test"));
  });
});
