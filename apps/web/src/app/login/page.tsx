import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isPublicSignupAllowed } from "../../lib/allow-public-signup";
import { loginErrorCode } from "../../lib/login-error";
import { LoginForm } from "./LoginForm";
import { DemoRolePicker } from "./DemoRolePicker";
import { assistantConsentPath } from "../../lib/mcp";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) for (const part of (Array.isArray(value) ? value : value === undefined ? [] : [value])) query.append(key, part);
  const assistantConsent = assistantConsentPath(query);
  const isDemoMode = process.env.DEMO_MODE === "true";
  const errorCode = loginErrorCode(params.error);
  const nextPath = assistantConsent ?? (typeof params.next === "string" && /^\/(?![\/\\])/.test(params.next) && !/[\x00-\x1f\\]/.test(params.next) ? params.next : "/dashboard");
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const marketingUrl = process.env.PUBLIC_MARKETING_URL;

  let session: { authenticated?: boolean; needsHousehold?: boolean } = {};
  try {
    const sessionBase = process.env.API_URL ?? "http://localhost:4000";
    const res = await fetch(`${sessionBase}/auth/session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (res.ok) {
      session = (await res.json()) as { authenticated?: boolean; needsHousehold?: boolean };
    }
  } catch {
    /* API not up */
  }

  // redirect() throws NEXT_REDIRECT — must run outside the try/catch above or it gets swallowed.
  if (session.authenticated && !(isDemoMode && params.demo === "switch")) {
    redirect(nextPath);
  }
  // Signed in but no household — on hosted, send them to checkout to finish. Without a
  // marketing site there's no self-serve path, so fall through and show a notice instead.
  if (session.needsHousehold && nextPath.startsWith("/join")) redirect(nextPath);
  if (session.needsHousehold && marketingUrl) {
    redirect(`${marketingUrl.replace(/\/$/, "")}/pricing?checkout=finish`);
  }
  const noHousehold = Boolean(session.needsHousehold);

  const googleEnabled = !isDemoMode && Boolean(
    process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  );
  const allowPublicSignup = isPublicSignupAllowed();
  const demoEmail = process.env.DEMO_OWNER_EMAIL ?? "demo@domi-ops.com";
  const demoPassword = process.env.DEMO_OWNER_PASSWORD ?? "DemoRivera2026!";

  let needsSetup = false;
  try {
    const sessionBase = process.env.API_URL ?? "http://localhost:4000";
    const setupRes = await fetch(`${sessionBase}/api/core/setup/status`, { cache: "no-store" });
    if (setupRes.ok) {
      const data = (await setupRes.json()) as { needsSetup?: boolean };
      needsSetup = Boolean(data.needsSetup);
    }
  } catch {
    /* API not up */
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="bg-page-gradient pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <div className="relative w-full max-w-[26rem] space-y-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:p-8">
        <header className="space-y-1 text-center">
          {(() => {
            const brand = (
              <>
                <picture>
                  <source srcSet="/icon-on-light.svg" media="(prefers-color-scheme: light)" />
                  <img src="/icon-on-dark.svg" alt="" width={40} height={40} className="mx-auto h-10 w-10" aria-hidden />
                </picture>
                <p className="font-display text-3xl font-semibold tracking-tight">Domi Ops</p>
              </>
            );
            // Only self-host installs with no separate marketing site (PUBLIC_MARKETING_URL
            // unset, e.g. whome) fall through to the plain, non-linked version below.
            return marketingUrl ? (
              <a href={marketingUrl} className="inline-block transition hover:opacity-80">
                {brand}
              </a>
            ) : (
              brand
            );
          })()}
          <h1 className="text-base font-medium text-[var(--color-text-muted)]">Sign in</h1>
        </header>

        {params.hosted === "1" && (
          <p
            className="rounded-[var(--radius-lg)] border border-[var(--color-accent)]/40 bg-[var(--color-accent-subtle)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-text)]"
            role="status"
          >
            Your household is ready — sign in with the email and password you just set.
          </p>
        )}

        {params.reset === "1" && (
          <p
            className="rounded-[var(--radius-lg)] border border-[var(--color-success-muted)] bg-[var(--color-success-muted)]/20 px-3 py-2.5 text-sm text-[var(--color-success)]"
            role="status"
          >
            Password updated — sign in with your new password.
          </p>
        )}

        {errorCode && errorCode !== "no-household" && (
          <p
            className="rounded-[var(--radius-lg)] border border-[var(--color-danger-muted)] bg-[var(--color-danger-muted)]/20 px-3 py-2.5 text-sm text-[var(--color-danger)]"
            role="alert"
          >
            Sign-in did not complete. Try again, or use your email and password. If it keeps happening, tell whoever runs this
            server{errorCode === "oauth" ? "" : ` (code: ${errorCode.slice(0, 60)})`}.
          </p>
        )}

        {(noHousehold || errorCode === "no-household") && (
          <p
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-text-muted)]"
            role="status"
          >
            You&apos;re signed in, but this account isn&apos;t set up with a household yet.
            {marketingUrl ? (
              <>
                {" "}
                <a
                  href={`${marketingUrl.replace(/\/$/, "")}/pricing?checkout=finish`}
                  className="font-medium text-[var(--color-accent)] underline-offset-2 hover:underline"
                >
                  Choose a plan to finish setup
                </a>
                .
              </>
            ) : (
              " Ask an admin to add you, or complete checkout to create one."
            )}
          </p>
        )}

        {!allowPublicSignup && !isDemoMode && needsSetup && (
          <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-text-muted)]">
            First household on this server?{" "}
            <Link href="/setup" className="font-medium text-[var(--color-accent)] underline-offset-2 hover:underline">
              Run setup
            </Link>{" "}
            with your <code className="font-mono text-xs">SETUP_TOKEN</code>.
          </p>
        )}

        {!allowPublicSignup && !isDemoMode && !needsSetup && !noHousehold && (
          <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-text-muted)]">
            New here? Ask your household owner to invite you by email or Google, or to set you up
            with a username from Household settings.
          </p>
        )}

        {isDemoMode && (
          <DemoRolePicker email={demoEmail} password={demoPassword} nextPath={nextPath} />
        )}
        {isDemoMode && (
          <p
            className="rounded-[var(--radius-lg)] border border-[var(--color-accent)]/40 bg-[var(--color-accent-subtle)] px-3 py-2.5 text-sm leading-relaxed text-[var(--color-text)]"
            role="status"
          >
            <strong className="font-medium">Demo login</strong>
            <span className="block mt-1 font-mono text-xs text-[var(--color-text-muted)]">
              {demoEmail}
              <br />
              {demoPassword}
            </span>
          </p>
        )}

        <LoginForm
          assistantConsent={assistantConsent}
          nextPath={nextPath}
          googleEnabled={googleEnabled}
          allowPublicSignup={allowPublicSignup && !assistantConsent}
          noHousehold={noHousehold || errorCode === "no-household"}
        />

        <p className="text-center text-xs text-[var(--color-text-muted)]">
          <Link
            href="/privacy"
            className="underline underline-offset-2 hover:text-[var(--color-text)]"
          >
            Privacy
          </Link>
          {" · "}
          <Link
            href="/terms"
            className="underline underline-offset-2 hover:text-[var(--color-text)]"
          >
            Terms
          </Link>
          {" · "}
          <Link
            href="/ethics"
            className="underline underline-offset-2 hover:text-[var(--color-text)]"
          >
            Ethics
          </Link>
        </p>
      </div>
    </main>
  );
}
