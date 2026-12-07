import { MarketingShell, SubmitButton, resolveMarketingUrls } from "@domi-ops/marketing-ui";

export const metadata = {
  title: "Founding beta admission | Domi Ops",
  robots: { index: false, follow: false },
  alternates: { canonical: "/beta" },
};
export const dynamic = "force-dynamic";

export default async function BetaAdmissionPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const urls = resolveMarketingUrls();
  const { error } = await searchParams;
  const errorMessage = error === "invalid_beta_code" ? "This code cannot be used with that email. Check the approved adult email and code, or contact support."
    : error === "checkout_expired_retry" ? "The previous Checkout expired. Submit your code again to continue."
    : error ? "Checkout needs another check before it can continue. Contact support if this persists." : null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "https://app.domi-ops.com";
  return <MarketingShell urls={urls}>
    <section className="mx-auto max-w-xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-semibold">Use your founding beta code</h1>
      <p className="text-[var(--color-text-muted)]">Approved testers receive 60 days with the full household bundle, with no card required. The beta ends without billing, even if a card is added. Paid renewal is a separate choice by the household owner.</p>
      {errorMessage ? <p role="alert" className="rounded border border-[var(--color-danger)] p-3 text-sm">{errorMessage}</p> : null}
      <form action={`${appUrl}/api/billing/beta/checkout`} method="post" className="space-y-4">
        <label className="block text-sm">Approved adult email<input name="email" type="email" autoComplete="email" maxLength={320} required className="mt-1 block min-h-11 w-full rounded border bg-[var(--color-surface)] px-3" /></label>
        <label className="block text-sm">One-use code<input name="code" autoComplete="off" maxLength={128} required className="mt-1 block min-h-11 w-full rounded border bg-[var(--color-surface)] px-3" /></label>
        <SubmitButton size="lg">Validate code and start beta</SubmitButton>
      </form>
      <p className="text-sm text-[var(--color-text-muted)]">Use the email approved for your code. Domi Ops validates it before opening Stripe. Never enter health details or information about children here. For fictional data, use the shared sample demo rather than creating a second household.</p>
      <p className="text-sm text-[var(--color-text-muted)]">After private feedback, approved testers can have their beta extended to six months total. Your household settings show the exact end date. The normal public plan remains $12/month or $120/year with a card-required 14-day trial.</p>
    </section>
  </MarketingShell>;
}
