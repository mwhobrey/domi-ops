# Homeschool attendance SEO test

## Scope and status

Deployed December 6, 2026 through the repository release workflow: [PR #420](https://github.com/mwhobrey/domi-ops/pull/420), v0.14.1, commit `90947b8`. **Indexing was requested successfully once at 21:24:47 UTC, confirmed 21:25:14 UTC. Never repeat this request.** Google Index inspection on December 7 confirmed the post-deploy crawl; the comparison awaits complete December 7–January 3 report data.

The permanent nightly demo reset fix shipped in [PR #421](https://github.com/mwhobrey/domi-ops/pull/421), v0.14.2, commit `2aee610`. The ordinary reset command passed after deployment. No database migration or new configuration was required. Reset cleanup is scoped to demo member IDs and refuses users with memberships in other households.

The original concern was an indexed page absent from the performance data reviewed. The exact-page Search Console baseline was subsequently captured and its CSV verified: zero impressions and clicks across all 28 days. Before deployment, URL Inspection showed the page indexed, last crawled November 18, 2026, with the intended canonical.

Test the attendance search intent on the existing `/homeschool` URL. Lead with “Track homeschool days and hours in one place.” Show the existing real product screenshot with fictional Rivera household records, make the attendance demo prominent, use the homepage anchor “Track homeschool attendance,” and publish one companion post at `/blog/how-to-track-homeschool-days-and-hours-without-a-spreadsheet`.

Additional focused pages cover pill organizer filling/refills, health trend comparisons, and the public read-only ChatGPT shopping/chores connection. Withings and MyAllyFile remain covered by `/health`. Standard household modules do not get new landing pages. This is not a full-site redesign.

## Before deployment: save the baseline

In Search Console, select the `domi-ops.com` domain property and Performance → Search results. Use search type Web, exact page `https://domi-ops.com/homeschool`, no query/country/device filter, and a custom range of the latest 28 complete days available before deployment. Record the report's data-through date and export the result. Search Console dates use Pacific Time; use the report's date labels consistently.

Capture total impressions first, then clicks, average position, and query rows as context. If the page does not appear, apply the exact page filter and inspect the total. Record “no data returned” when applicable; do not substitute zero without evidence. Preserve filters and property in the receipt. If the baseline is zero, report the later absolute increase rather than a percentage change. Do not compare a query-filtered baseline with an unfiltered post-deploy result.

| Receipt | Value |
| --- | --- |
| Baseline dates, filters, export, impressions | November 7–December 4, 2026; domain property `domi-ops.com`, Web, exact page `https://domi-ops.com/homeschool`, no other filters; 0 impressions, 0 clicks; query table says No data. Observed December 6 before deployment. Verified CSV export: [baseline ZIP](evidence/homeschool-baseline-2026-12-06.zip), 28 daily rows with zero impressions and clicks; Filters.csv preserves the exact page and search type. |
| Deployment commit and time | `90947b81c1d3da78b0a40510c1e9f06cdbcc15d8`; official hosted deploy completed December 6, 2026 at 21:20:32 UTC. Permanent demo fix `2aee610c5503043af579735d3819bcfc4c18f8c5` deployed as v0.14.2. |
| Live verification | Homepage, attendance page, article and specialist pages returned 200, expected titles/canonicals, indexable directives, sitemap entries and valid structured data. Browser captures reviewed at 1280×900 and 390×844 for homepage, attendance page and article; navigation to `/homeschool` and populated demo verified. The v0.14.3 full-size image link was verified live December 7 at 1280×900 and 390×844; it opens the genuine tracker image, and native image zoom makes its labels readable. |
| One indexing request time/result | December 6, 2026, 21:24:47 UTC; success confirmed 21:25:14 UTC: added to priority crawl queue. Do not repeat. Live test passed before requesting. |
| First confirmed post-deploy Google crawl | Observed December 7 in Google Index URL Inspection: December 6, 2026 at 21:25:49 UTC (3:25:49 PM America/Chicago, UTC−06:00), Googlebot smartphone, successful fetch, crawl/index allowed, page indexed; user canonical is the homeschool URL and Google-selected canonical is Inspected URL. The saved crawled-page HTTP response confirms `X-Google-Crawl-Date: Sun, 06 Dec 2026 21:25:49 GMT`, 5 minutes 17 seconds after deployment at 21:20:32 UTC. |
| Post-recrawl 28-day range and impressions | December 7, 2026–January 3, 2027 inclusive; partial crawl day excluded. Totals await complete Search Console data after the range ends. |

## After deployment: verify and request once

1. Verify the live page returns HTTP 200 with the attendance title, description, one H1, self-canonical, visible tracker and working demo button. Check desktop and mobile.
2. Verify the homepage anchor, companion post, specialist pages, robots allowance and sitemap URLs on production. Check no `noindex` directive or blocking `X-Robots-Tag` is present.
3. Inspect `https://domi-ops.com/homeschool` in Search Console. Save the current last-crawl time, canonical selection and index status. Run the live URL test, then request indexing **once** after the new version is live. Record the success message and time. Do not repeat the request while waiting.
4. Inspect later until the reported last-crawl timestamp is after deployment. Record that timestamp; a submitted request is not a confirmed recrawl or indexing result. Verify the Google-selected canonical still matches the intended URL. New feature pages are discoverable through links and the sitemap; monitor their indexing separately without treating discovery as confirmed inclusion.

Google documents the individual URL request flow and notes that repeated requests do not speed crawling: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl

## Measure after the recrawl

Let R be the date of the first confirmed post-deploy crawl as recorded in Search Console. Use the next report day as day 1 so a partial crawl day is excluded. Collect 28 complete report days, days R+1 through R+28 inclusive. Wait until Search Console has complete data through the end date. Keep the same property, Web search type, exact page and other filters as the saved baseline.

Compare total `/homeschool` impressions with the baseline, reporting the absolute change and percentage change only when the baseline is greater than zero. Use query rows and average position to explain any change. Clicks and CTR are secondary because traffic was too sparse for clicks to be the main signal. Log new-page indexing separately from the attendance experiment.

This is an observational before/after test. Record other deployments, holiday timing and substantial search changes during the window. Do not attribute every impression change to the copy, and do not treat a crawl or index status alone as evidence of improved visibility.

A daily follow-up in the originating chat checks for deployment and a confirmed recrawl before fixing the comparison window. It must preserve the single-request receipt, avoid repeating unchanged blockers, and stop once the comparison is delivered or the owner cancels the test. The recrawl is confirmed and the window is fixed at December 7–January 3. The follow-up waits until that range ends, then checks reporting completeness before exporting and comparing totals. Later releases do not reset the window.

## Verification and demo receipt

- Production marketing build (including TypeScript), marketing ESLint, and 39 marketing library tests passed on December 6. Desktop and 390px mobile attendance layouts were visually reviewed; mobile had no horizontal overflow. The companion post and Health Trends page rendered correctly.
- The Parent shortcut preserves `/school/records`. After the scoped reset, the browser showed Lucas with 19 days / 26.5 hours and Sofia with 18 days / 46.5 hours for July 2026–June 2027. A subsequent live mobile smoke again showed populated Lucas records.
- Nightly reset had rolled back because school records require household RLS context, whereas the reset used only worker scan context. The seed content wrapper now establishes household context; the new restricted-role integration test and ordinary hosted reset command passed. Non-demo household/member counts were preserved.
- The screenshot in the landing-page hero is a genuine existing capture with sample data, not a claim that the current public demo has identical totals.
- Owner authorized commit, PR, deployment after passing checks, and fixing the demo on December 6. Preserve hosted demo read-only access: the API is shared with real households and deployment-wide demo protections do not establish tenant-specific protection for writable demo accounts.
