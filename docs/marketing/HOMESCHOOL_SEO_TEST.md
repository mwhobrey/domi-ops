# Homeschool attendance SEO test

## Scope and status

Prepared December 6, 2026. Local changes only until a reviewed PR is merged and a release is deployed through the repository release workflow. No indexing request has been made for these changes.

Patch release target: v0.14.1. No database migration or new configuration required. Refresh the fictional demo household using the existing reset process after the new API image is running; this replaces demo accounts and invalidates existing demo sessions. Reset cleanup is scoped to demo member IDs and refuses users with memberships in other households.

The user reports that Google indexed `/homeschool`, but it did not appear in the Search Console performance data previously reviewed. That is historical context, not a measured zero-impression baseline. Current Search Console access through the existing Chrome tab timed out twice during this session.

Test the attendance search intent on the existing `/homeschool` URL. Lead with “Track homeschool days and hours in one place.” Show the existing real product screenshot with fictional Rivera household records, make the attendance demo prominent, use the homepage anchor “Track homeschool attendance,” and publish one companion post at `/blog/how-to-track-homeschool-days-and-hours-without-a-spreadsheet`.

Additional focused pages cover pill organizer filling/refills, health trend comparisons, and the public read-only ChatGPT shopping/chores connection. Withings and MyAllyFile remain covered by `/health`. Standard household modules do not get new landing pages. This is not a full-site redesign.

## Before deployment: save the baseline

In Search Console, select the `domi-ops.com` domain property and Performance → Search results. Use search type Web, exact page `https://domi-ops.com/homeschool`, no query/country/device filter, and a custom range of the latest 28 complete days available before deployment. Record the report's data-through date and export the result. Search Console dates use Pacific Time; use the report's date labels consistently.

Capture total impressions first, then clicks, average position, and query rows as context. If the page does not appear, apply the exact page filter and inspect the total. Record “no data returned” when applicable; do not substitute zero without evidence. Preserve filters and property in the receipt. If the baseline is zero, report the later absolute increase rather than a percentage change. Do not compare a query-filtered baseline with an unfiltered post-deploy result.

| Receipt | Value |
| --- | --- |
| Baseline dates, filters, export, impressions | November 7–December 4, 2026; domain property `domi-ops.com`, Web, exact page `https://domi-ops.com/homeschool`, no other filters; 0 impressions, 0 clicks; query table says No data. Observed December 6 before deployment. Verified CSV export: [baseline ZIP](evidence/homeschool-baseline-2026-12-06.zip), 28 daily rows with zero impressions and clicks; Filters.csv preserves the exact page and search type. |
| Deployment commit and time | Pending approved PR/release |
| Live verification | Pending deployment |
| One indexing request time/result | Pending live verification |
| First confirmed post-deploy Google crawl | Pending URL Inspection |
| Post-recrawl 28-day range and impressions | Pending recrawl and complete report data |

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

A daily follow-up in the originating chat checks for deployment and a confirmed recrawl before fixing the comparison window. It must preserve the single-request receipt, avoid repeating unchanged blockers, and stop once the comparison is delivered or the owner cancels the test. The dates and totals above remain pending until observed.

## Local verification and live demo gate

- Production marketing build (including TypeScript), marketing ESLint, and 39 marketing library tests passed on December 6. Desktop and 390px mobile attendance layouts were visually reviewed; mobile had no horizontal overflow. The companion post and Health Trends page rendered correctly.
- The direct demo URL preserves `/school/records` in the login query. The live Parent shortcut instead lands on `/school`; selecting Records reaches the tracker. The default Lucas student showed zero days and hours for July 2026–June 2027 and a read-only subscription banner. Do not describe the current live demo as a verified populated attendance experience.
- The current repository demo seed already inserts relative-date attendance and hours for both students and sets a 180-day target (`packages/db/src/seed-demo/content.ts`). No seed code change or live reset was attempted. Before launching the SEO test, reconcile the deployed demo version/reset process and verify current sample days/hours as Parent. A seed reset replaces the shared fictional household; use the established operator process with its applicable authorization. Do not reset a real household.
- The screenshot in the landing-page hero is a genuine existing capture with sample data, not a claim that the current public demo has identical totals.
- Owner authorized commit, PR, deployment after passing checks, and fixing the demo on December 6. Parent shortcut retains `/school/records`; the existing seed provides recent days and hours. Preserve hosted demo read-only access: the API is shared with real households and deployment-wide demo protections do not establish tenant-specific protection for writable demo accounts. Live verification remains required after deployment/reset.
