import type { ReactNode } from "react";
import {
  AnchorButton,
  LinkButton,
  MarketingShell,
  ThemeAwareScreenshot,
  marketingScreenshotPath,
  resolveMarketingUrls,
  type MarketingScreenshot,
} from "@domi-ops/marketing-ui";
import { faqJsonLd, type FaqItem } from "@/lib/faq";

export type AudiencePageProps = {
  eyebrow: string;
  headline: ReactNode;
  lead: string;
  hero: { shot: MarketingScreenshot; alt: string };
  heroCaption?: string;
  heroZoomLabel?: string;
  demoLabel?: string;
  demoPath?: string;
  related?: { href: string; label: string }[];
  pillars: { title: string; body: string }[];
  gallery: { shot: MarketingScreenshot; alt: string; caption: string }[];
  /** Honest limits. Rendered as its own block so nobody has to hunt for what isn't there. */
  notYet: { title: string; body: string };
  faq: FaqItem[];
  closing: { title: string; body: string };
};

export function AudiencePage(props: AudiencePageProps) {
  const urls = resolveMarketingUrls();
  const demoHref = urls.demo && props.demoPath
    ? `${urls.demo}${props.demoPath}`
    : urls.demo;

  return (
    <MarketingShell urls={urls}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(props.faq)) }}
      />

      <section className="relative overflow-hidden">
        <div className="bg-dot-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="space-y-6">
              <p className="text-label text-[var(--color-accent)]">{props.eyebrow}</p>
              <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                {props.headline}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-[var(--color-text-muted)]">
                {props.lead}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {!props.demoLabel ? <LinkButton href="/pricing" size="lg">See the household plan</LinkButton> : null}
                {demoHref ? (
                  <AnchorButton href={demoHref} size="lg" variant={props.demoLabel ? "primary" : "secondary"}>
                    {props.demoLabel ?? "Try the demo"}
                  </AnchorButton>
                ) : null}
                {props.demoLabel ? <LinkButton href="/pricing" size="lg" variant="secondary">See the household plan</LinkButton> : null}
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Cloud: $12/month or $120/year · 14-day trial, card required · Demo: no card
              </p>
            </div>
            <figure className="space-y-3">
              <ThemeAwareScreenshot
                {...props.hero.shot}
                alt={props.hero.alt}
                preload
                className="max-w-full rounded-[var(--radius-xl)] shadow-[var(--shadow-elevated)] lg:justify-self-end"
              />
              {props.heroCaption ? <figcaption className="text-sm text-[var(--color-text-muted)]">{props.heroCaption}</figcaption> : null}
              {props.heroZoomLabel ? <a href={marketingScreenshotPath(props.hero.shot, "light")} target="_blank" rel="noopener noreferrer" className="inline-block py-2 text-sm text-[var(--color-accent)] underline underline-offset-4">{props.heroZoomLabel}</a> : null}
            </figure>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--color-border)]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-6 sm:grid-cols-2">
            {props.pillars.map((p) => (
              <article
                key={p.title}
                className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
              >
                <h2 className="text-lg font-semibold">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  {p.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {props.gallery.length ? <section className="border-t border-[var(--color-border)] bg-[var(--color-surface-elevated)]/50">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2">
          {props.gallery.map((g) => (
            <figure key={g.caption} className="space-y-3">
              <div className="overflow-hidden rounded-[var(--radius-xl)] shadow-[var(--shadow-card)]">
                <ThemeAwareScreenshot
                  {...g.shot}
                  alt={g.alt}
                  className="w-full rounded-none border-0 shadow-none"
                />
              </div>
              <figcaption className="text-sm text-[var(--color-text-muted)]">{g.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section> : null}

      <section className="border-t border-[var(--color-border)]">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6">
            <h2 className="text-lg font-semibold">{props.notYet.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              {props.notYet.body}
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--color-border)]">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Common questions</h2>
          <div className="mt-6 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
            {props.faq.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {item.q}
                  <span
                    className="shrink-0 text-xl text-[var(--color-text-muted)] transition group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {props.related?.length ? (
        <section className="border-t border-[var(--color-border)]">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <h2 className="text-xl font-semibold">Keep exploring</h2>
            <ul className="mt-4 flex flex-wrap gap-4">
              {props.related.map((link) => <li key={link.href}><LinkButton href={link.href} variant="secondary">{link.label}</LinkButton></li>)}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="relative overflow-hidden border-t border-[var(--color-border)]">
        <div className="bg-dot-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="font-display text-3xl font-semibold tracking-tight">{props.closing.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-[var(--color-text-muted)]">{props.closing.body}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {demoHref ? (
              <AnchorButton href={demoHref} size="lg" variant="secondary">
                {props.demoLabel ?? "Try the demo"}
              </AnchorButton>
            ) : null}
            <LinkButton href="/pricing" size="lg">
              See the household plan
            </LinkButton>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
