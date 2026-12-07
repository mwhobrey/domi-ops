"use client";
import { useState } from "react";

type Quote = { id: string; plan: "monthly" | "annual"; amount: number; currency: string; firstChargeAt: string; chargeAtCheckout: boolean; expiresAt: string };

export function KeepHousehold({ timeZone }: { timeZone: string }) {
  const [plan, setPlan] = useState<"monthly" | "annual">("monthly");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function request(path: string, body: unknown) {
    const response = await fetch(`/api/billing/keep/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error === "keep_checkout_already_started" ? "A checkout is already in progress. Resume it or contact support before starting another." : result.error === "owner_required" ? "Only the household owner can choose paid renewal." : "Your billing details may have changed. Review the plan again, or contact support if this continues.");
    return result;
  }

  async function review() {
    setPending(true); setError(null); setConfirmed(false);
    try { const result = await request("quote", { plan }); setQuote(result); setPlan(result.plan); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load billing details."); }
    finally { setPending(false); }
  }
  async function keep() {
    if (!quote || !confirmed) return;
    setPending(true); setError(null);
    try {
      const result = await request("confirm", { quoteId: quote.id, confirmed: true });
      window.location.assign(result.url);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start checkout."); setPending(false); }
  }
  const firstCharge = quote ? new Date(quote.firstChargeAt).toLocaleDateString("en-US", { timeZone, year: "numeric", month: "long", day: "numeric" }) : "";
  const price = quote ? new Intl.NumberFormat("en-US", { style: "currency", currency: quote.currency }).format(quote.amount / 100) : "";

  return <section aria-label="Keep this household" className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
    <h3 className="font-semibold">Keep this household</h3>
    <p className="text-sm text-[var(--color-text-muted)]">Keep your history, files, members, and sharing permissions. Paid renewal starts only when you explicitly choose it.</p>
    <label className="block text-sm">Household plan
      <select value={plan} disabled={pending} onChange={(e) => { setPlan(e.target.value as "monthly" | "annual"); setQuote(null); setConfirmed(false); }} className="ml-2 rounded border bg-[var(--color-surface)] p-2">
        <option value="monthly">$12/month</option><option value="annual">$120/year</option>
      </select>
    </label>
    <button type="button" disabled={pending} onClick={() => void review()} className="min-h-11 rounded border px-4 text-sm">Review this plan</button>
    {quote ? <div className="space-y-3 text-sm">
      <p><strong>{price} {quote.plan === "monthly" ? "per month" : "per year"}</strong>. {quote.chargeAtCheckout ? <>First charge: when you confirm payment at Stripe Checkout. Today is <strong>{firstCharge}</strong> ({timeZone}); completing Checkout on another day moves the first charge to that day. There is no second trial.</> : <>First charge: <strong>{firstCharge}</strong> ({timeZone}). Nothing is due today; your remaining beta time stays free.</>}</p>
      <label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} disabled={pending} className="mt-1" /><span>I choose this paid plan and authorize recurring renewal at the price shown, with the first charge {quote.chargeAtCheckout ? "when I confirm payment at Stripe Checkout" : `on ${firstCharge} (${timeZone})`}.</span></label>
      <button type="button" disabled={pending || !confirmed} onClick={() => void keep()} className="min-h-11 rounded bg-[var(--color-accent)] px-4 text-[var(--color-accent-fg)]">Confirm and continue to Stripe</button>
    </div> : null}
    {error ? <p role="alert" className="text-sm text-[var(--color-danger)]">{error}</p> : null}
  </section>;
}
