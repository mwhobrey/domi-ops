# Changelog

All notable changes to Domi Ops are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows
[Semantic Versioning](https://semver.org/) — see [docs/RELEASE_PROCESS.md](docs/RELEASE_PROCESS.md).

This file starts tracking from 2026-08-30. Earlier history lives in `git log` and closed Linear issues.

## [Unreleased]

### Added

- Added a January homeschool records check-in post to the blog, date-gated to January 7, 2027 in America/Chicago.
- Added a 2027 household setup post to the blog, date-gated to December 30, 2026 in America/Chicago.
- Added a public Ethics page covering household privacy, AI access and voluntary research participation.

### Fixed

- Medication reminder scans of the same household that overlap now take turns, so a duplicated job no longer fails on the sent-reminder unique index or stores the same inbox reminder twice.

## [0.15.1] - 2026-12-13

### Changed

- Identified MikeWhob Labs LLC as the Domi Ops Cloud operator and updated the privacy, terms, support, billing and vulnerability reporting contacts.

## [0.15.0] - 2026-12-11

Requires migrations 0111 and 0112 and restricted application-role re-grant. Hosted beta admission, recruitment, lifecycle notices and recovery messaging remain disabled. File-backup and independent deletion-ledger preparation is hosted-only and opt-in; no control database, backup job or purge is activated. No new configuration is required for self-hosted installations.

### Added

- Prepared a bounded encrypted off-host file backup job, quarantine recovery, explicit seven-day repository aging, independent monitor hooks and fresh control-ledger role provisioning. Local Docker rehearsals cover restore integrity, interrupted pruning and restricted credentials; installation leaves scheduling disabled and production provisioning remains pending.

- Independent append-only household deletion ledger, cached API/worker restore checks, offline replay and encrypted file-backup restore verification. Restore protection is opt-in after control infrastructure is provisioned; beta access, recruitment and automatic purging remain disabled.

- Founding beta admission with one-use approved-email codes, a 60-day no-card trial and scheduled cancellation, private-feedback extension to six months total, and explicit owner confirmation for paid continuation or reactivation of the same household. Admission and lifecycle notices default to disabled pending real sandbox receipts.
- Owner payment-failure, expiry and recovery notices with durable delivery receipts. The proposed 90-day recovery date remains disabled pending deletion and backup/restore verification; no purge is scheduled. Migrations `0111_founding_beta` and `0112_billing_lifecycle_notices` require the normal admin migration and app-role grant steps.

### Fixed

- Checkout explicitly retains standard Stripe billing when an account defaults to Managed Payments, including beta admission and household continuation/reactivation.
- Standard signup explicitly limits Checkout to cards for the normal card-required trial.
- Beta deadline updates and paid continuation no longer send mutually exclusive Stripe cancellation parameters, allowing real webhook provisioning and card setup to complete.

- Payment retries and later cancellation preserve the original 72-hour grace/read-only cutoff. Household archives exclude beta admission, paid-choice and notice records.

## [0.14.4] - 2026-12-07

### Fixed

- Added the homepage's self-canonical URL, found missing during the focused homeschool SEO live checks. No migration or configuration change is required.

## [0.14.3] - 2026-12-06

### Fixed

- Added a full-size tracker screenshot link to the homeschool page so mobile visitors can inspect small calendar and hours-log labels. Recorded the deployed SEO and demo repair, the verified zero-impression baseline and the single successful indexing request. No migration or configuration change is required.

## [0.14.2] - 2026-12-06

### Fixed

- Demo content seeding now uses the new household's tenant context, so hosted nightly resets can populate attendance days and instruction hours under the restricted database role. Existing row-level security policies and shared-demo read-only access are unchanged. No migration is required.

## [0.14.1] - 2026-12-06

### Changed

- Focused the homeschool landing page on attendance, days and instruction hours, with the actual sample-data tracker and a direct demo link. Added a practical companion guide and dedicated pages for pill organizer filling and refills, health trend comparisons, and the public read-only ChatGPT connection.

### Fixed

- The Parent demo shortcut preserves the attendance Records destination. The shared hosted demo keeps its existing read-only access while operators refresh the fictional attendance data.
- Demo resets delete only accounts belonging to the Rivera demo household and refuse to reset if one also belongs to another household. Matching names elsewhere no longer trigger account deletion.

## [0.14.0] - 2026-12-05

- Fixed dashboard calendar cards appearing when calendar sync is disabled, aligned the month grid and Today action with the household timezone, collapsed repeated check overlays, and included goals in module flags (#385).
- Made Sentry errors actionable with release/service/module-route tags, classified network/database errors, sanitized HTTP breadcrumbs, and source-mapped code locations while removing private content and preventing inferred user geography. See [diagnostics operations](docs/SENTRY_DIAGNOSTICS.md).
- Updated the next dependency maintenance group, with a unified postgres.js 4.2.0 resolution for Drizzle compatibility and an explicit Redis driver so the worker can start after deduplication. Patched cross-spawn in the isolated MCP compatibility harness.
- Updated AWS S3, Better Auth, SQLite types, and ioredis dependencies; retained Redis RESP2 behavior and patched the minimatch and websocket-driver lockfile resolutions.
- Reworked the Health Trends tab and VitalsMedicationExplorer into a Cross-Compare & Correlation Explorer (Milestone 2 — #384, #390): added bulk medication selection controls (`Select all`, `Clear all`, `Scheduled only`, `As-needed only`, `Changed in range`, per-group filter pills, medication search, per-medication `only` soloing, and per-member `sessionStorage` persistence); expanded the explorer from vitals-only to all tracked health series (Vitals, Sleep duration/score/stages, Watch steps/active minutes, Daily/Weekly exercise minutes, Pain severity overall & by body region, Nutrition calories & macros, and Daily scheduled medication adherence % & PRN dose counts) with dual-axis comparison (`Compare against`), same-day and next-day (`+1d`) Pearson correlation summaries, before/after comparison on both primary and secondary metrics, and quick date-range presets (`7d`, `14d`, `30d`, `90d`, `6m`, `1y`) using `useHouseholdToday()`.
- Reworked Health Medications & Groups (Milestone 1 — #382, #383, #389): reassigning a medication to another household member now clears any group memberships from the previous person's groups and enforces member ownership across group queries, glance summaries, and reminder scans; duplicate group names in the medication sheet are disambiguated with member labels and schedule summaries; the Individual medications card is now a full alphabetical directory of all medications (both grouped and standalone) with filter pills (`All`, `Grouped`, `Standalone`, `As needed`, `Paused`), instant search, group membership badges, and delete support; the Checks tab now includes a member filter bar; and `OrganizerScheduleStep` defaults its anchor date to the household timezone (`useHouseholdToday()`).
- Consolidated open Dependabot updates (#370, #371, #372, #373, #376, #377): upgraded the maintenance group (Better Auth 1.7.27, Sentry 11.16.0, Hono, BullMQ, AWS SDK, Lucide, Recharts, Stripe, Nodemailer, Turbo, Vitest), patched `minimatch` 11.0.8 / `typescript-eslint` 8.73.0, and upgraded `postgres` 4.1.1, `web-push` 4.0.0, `@revenuecat/purchases-capacitor` 14.1.2, and `better-sqlite3` 13.2.0 with unified lockfile resolution and Alpine build tooling in `apps/www/Dockerfile`.
- The FAQ answer about canceling Cloud now matches the Terms: billing is through the web and managed in Settings. The privacy policy and Terms show a last-updated date of November 27, 2026.
- The About, Privacy, and Terms pages on domi-ops.com now have their own share title, description, and URL instead of the homepage's. The Terms now say billing is through the web, with store purchases covered only if an app store option becomes available.
- Added a National Poison Prevention Week blog post, date-gated to March 23, 2027 in America/Chicago.
- Added an RSS feed at [domi-ops.com/blog/rss.xml](https://domi-ops.com/blog/rss.xml) and a generated share image for each blog post. Both follow the same America/Chicago date gate as the index, post pages, and sitemap.
- Added a blog at [domi-ops.com/blog](https://domi-ops.com/blog). Posts are markdown files in the repo, and they stay off the index, the post URL, and the sitemap until their date in America/Chicago.

- Fixed discovery of additional permissions for the existing public ChatGPT
  connection. Eligible tool definitions now declare their required scopes and
  prompt for additional consent when needed. Every call still requires its
  granted scopes, member permissions and selected sources; other clients retain
  their existing discovery behavior. No database migration or app ID change.
- Updated application and build dependencies, including Next.js, the editor,
  authentication, MCP, queue and storage libraries. The authentication packages
  now resolve to a matching version across workspaces, and the combined lockfile
  includes the pending compatible Dependabot updates. No configuration or database
  migration is required.
- Updated transitive Zod and gRPC JS dependencies to patched versions for their
  memory-exhaustion and certificate-validation advisories.

- Grok Bot's consent disclosure now describes the MCP abilities and sources chosen
  for that connection, rather than incorrectly limiting the approval to shopping
  and chores when medication groups or calendar busy times are also offered.

- Calendar availability now tells an assistant how to report each result, in a note sent
  beside the result as well as in the tool description: say which busy blocks are listed
  or that none is, never that a time is free or open, and never that the list is
  complete. The result's fields and schema are unchanged, and no event detail is added.

- Changing an assistant-recorded dose in Health now makes the entry the member's own:
  after a status or time edit it no longer says "recorded by an assistant". Entries
  that were not changed keep the mark, and the assistant's activity history is kept.
- An assistant that reaches its limit of 10 actions a minute is now told so. The
  refusal reads `rate_limited`, gives the wait, and tells the assistant not to retry
  on its own. The limit is unchanged and nothing is saved for a refused action.
- Provider packages are version 0.2.1. The household actions skill (0.1.1), the
  briefing skill (0.1.2) and the calendar and connection tool descriptions now keep an
  assistant from claiming access to areas it has no tool for, from saying outside
  calendar events are included, and from calling a busy list complete. The Claude
  plugin source in `integrations/claude/domi-ops-household` is 0.2.1.

## [0.13.0] - 2026-11-13

Upgrades from v0.12.0 require migrations `0108_mcp_capabilities` through
`0110_mcp_calendar_availability` and a re-grant of the restricted app role. Use the
documented deployment scripts; hosted CI deploy uses `deploy-hosted.sh --migrate`.
Existing assistant connections keep their reads and do not need to reconnect. Every
new assistant ability stays off until an operator lists it.

- README and the marketing site now link the public Domi Ops ChatGPT listing
  ([Available in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6ae0aba26a6481919c67125a963fa4f9))
  for the read-only Cloud shopping-and-chores plugin.
- Assistants can report when a member is busy on calendars that member chooses, as
  merged busy blocks with no event titles, locations, people or calendar names. Events
  imported from Google Calendar are left out and the assistant is told so. Inert unless
  an operator lists `calendar:read` in `MCP_READ_SCOPES` and the member switches it on
  and picks calendars. Migration 0110.
- Provider packages are version 0.2.0 and include a household actions skill. Listing
  drafts, review cases and the privacy policy's assistant section describe the new
  abilities. The Claude plugin source in `integrations/claude/domi-ops-household` is
  now 0.2.0 as well; Claude's portal reads it from `main`, so re-validate there only
  once the hosted server offers the new scopes. Nothing is submitted; see
  [the acceptance guide](docs/MCP_ASSISTANT_ACTIONS_ACCEPTANCE.md).
- Grok Bot can hold the same assistant abilities as Claude and ChatGPT: shopping add,
  medication groups and calendar availability. Selected notes stay unavailable to it,
  and `MCP_GROK_BOT_ENABLED` is still refused when `MCP_READ_SCOPES` lists `notes:read`.
- A medication group's label is sent to the assistant as the member wrote it. The
  consent screen, setup text, privacy policy and package descriptions now say that the
  separate medication fields are withheld and that a label naming a medication would
  share that name. A cleared label is called out before saving, since a blank one falls
  back to the group's own name.
- Fixed: changing access could replace a connection's stored medication group or
  calendar selection when the stored selection had failed to load. The editors now wait
  for it and offer a retry.
- An operator can withdraw an assistant action (`MCP_DIRECT_ACTIONS_ENABLED=false`, or
  dropping it from `MCP_DIRECT_ACTIONS`) without disconnecting anyone. Before, a
  connection that had been granted the action's scope was refused on every call, reads
  included, until its member reconnected. Now only the action stops, and it returns
  when the operator lists it again.
- A connection approved through an older server build during a rolling deploy keeps the
  reads it approved instead of arriving with nothing switched on.
- Fixed: "Remove permissions" failed for an assistant connection holding more than four
  permissions.

- Assistant connections now have per-connection capabilities. A member can leave a
  requested read (shopping, chores or notes) switched off when connecting, and review
  or turn off capabilities later. Existing connections keep exactly the reads they
  already had. The consent screen can show the exact data an assistant would receive
  before anything is shared. Adds the foundation for direct assistant actions, which
  stay off:
  `MCP_DIRECT_ACTIONS_ENABLED` defaults to false, so the registered actions are unavailable.
  See [the pilot spec](docs/MCP_ASSISTANT_ACTIONS_SPEC.md).
  The first action, adding an item to the shared shopping list, exists but is inert
  until an operator lists `shopping.add` in `MCP_DIRECT_ACTIONS` and a member switches
  it on for a connection. Items added this way show "Added by ..." in the shopping list.
  A member can also share chosen medication groups with an assistant as a label,
  times and logging status, and let it record a group as taken. The label is sent as
  written; the separate medication names,
  strengths and history are never sent. This too is off until an operator lists
  `health:read` in `MCP_READ_SCOPES` and `health.groups.log` in `MCP_DIRECT_ACTIONS`.
  **Migration:** `0109_mcp_med_group_selections` adds two tables and one column.
  **Migration:** `0108_mcp_capabilities` adds two tables and backfills capability rows
  for existing connections. Re-grant the restricted app role after migrating.
- Hosted deploys now use the image tag the caller sets (CI tag deploys, or
  `DOMI_OPS_IMAGE_TAG=X deploy/deploy-hosted.sh`) even when compose `.env` pins
  `DOMI_OPS_IMAGE_TAG`. Before, `.env` won, so the v0.12.0 hosted deploy stayed on
  `fc3e1e4` and skipped migrations 0106 and 0107. An existing `.env` pin is updated
  to the deployed tag after `compose up`.

## [0.12.0] - 2026-11-08

Upgrades from v0.11.3 require migrations `0103_mcp_authorization` through
`0107_health_supply_pills` and a re-grant of the restricted app role. Use the
documented deployment scripts; hosted CI deploy uses `deploy-hosted.sh --migrate`.
Consent policy v3 requires existing assistant connections to reconnect; ordinary
sessions and Google grants are preserved.

- Medication supply can be entered in pills where a medication has a fixed dose:
  the pill organizer fill, Set supply, first-run setup and Mark received. The count
  is turned into whole days by walking the real schedule, starting when the
  organizers run out, so weekday-only medications come out right. The run-out
  date stays in days and logging a dose still never changes it. After a fill, the
  field starts from the last count less the pills that fill used, shown before
  saving. As needed, short-interval and non-pill medications keep days.
- Filling a pill organizer counts the days with a dose, so a medication taken only
  on some weekdays goes in with one save instead of one per week.
- An interval pill taken every day or longer (weekly, bi-weekly, every X days) can
  set pills per dose on its edit screen, and its supply is then entered in pills too.
- Migration: `0107_health_supply_pills` adds `outside_quarters` to
  `health_medication_supply` and `health_medication_supply_revisions`, and
  `interval_dose_quarters` to `health_medications`.
- Pill organizer fills can now skip a medication that is out of stock or staying
  in its bottle this time, and a session of only skips can finish. Out of stock
  counts nothing left outside the organizers so it comes up for a refill, and the
  next fill offers those days again. A scheduled pill can also be kept
  out of the organizer for good, so it no longer blocks setup.
- Migration: `0106_health_organizer_skips` adds `health_medications.organizer_excluded`
  and the `health_organizer_session_skips` table. Run migrations as the migration
  role and re-grant the restricted app role before deploying this build.
- Add the disabled reviewed-write foundation: encrypted proposals, signed-in
  member review, exact-change confirmation, expiry and safe retry receipts for
  hosted and self-hosted servers. Shopping/chore revisions detect concurrent edits.
  No production write actions are registered; existing assistant grants stay read-only.
- Migration: `0105_mcp_reviewed_writes` adds proposal/activity tables and revision
  counters/triggers. Run migrations as the migration role and re-grant the restricted
  app role before deploying this build; keep reviewed-write flags disabled.
- Add default-disabled Grok Bot read-only onboarding groundwork, a pinned shared
  Cursor cloud OAuth profile, account-wide privacy guidance and credential-free
  portable briefing package generation. Installed-client acceptance and directory
  submission remain pending; no existing grant is widened or live service enabled.
- MCP chore reads retain child-assigned chores while replacing their assignee
  names with `Household member`, including account-name fallback, on hosted and
  self-hosted deployments. Adult assignees and unassigned chores retain their labels.
- Optional ChatGPT onboarding uses its published OAuth identity and managed signing
  keys, with hosted/self-hosted setup guidance and credential-free plugin packaging.
  Household/member consent and existing read-only permissions remain required.
- Optional Claude onboarding recognizes its published OAuth identity on hosted
  and self-hosted servers, removing manual client registration and adding a
  connection link in AI connections. Household/member consent remains required.
  Added assistant-sharing privacy disclosure and connector submission materials.
- Optional deployment-wide MCP read-scope configuration keeps discovery and
  authorization aligned for shopping/chore-only pilots. Disabled scopes are
  rejected during registration, consent, refresh and live access. This prevents
  a discovery-driven client from requesting notes when that pilot excludes them.
  Existing deployments retain all three reads unless explicitly narrowed.

### Fixed

- Medication interval schedules now accept up to 365 days (for example, every 14 days), interval schedule save failures show clear messages instead of a generic API 400, stored max-doses values above 24 are no longer silently clamped, and medication calendar/today/dose-edit interval clocks now load enough dose history for long intervals.

- Household briefing skill v0.1.1 instructs assistants to distinguish record
  counts from quantities and avoid inferring unseen totals or duplicate records
  from numbered/repeated titles. Claude and ChatGPT packages are versioned 0.1.2.
- The hosted environment example sets a database connection budget for the API's
  two pools and worker pool, preserving operator capacity on small managed
  clusters. Existing deployments must configure their own pool limit.

- The public Caddy template redirects `www` aliases for marketing, app and demo
  to their canonical HTTPS hosts, preserving paths and query strings. Existing
  installs must add the DNS records and update their live Caddyfile.

- ChatGPT submission descriptions and generated setup text match the selected
  read permissions, including packages that exclude notes or a household domain.

- AI consent stays locked while returning to an assistant after approval or
  denial. Successful approval no longer flashes the interrupted-approval warning;
  failed approvals still require a fresh flow. Read labels explicitly identify
  shared household shopping and chores.

- MCP batch request bodies are rejected before dispatch so one HTTP admission
  cannot run multiple tool calls under a single rate charge/concurrency lease.
  Both legacy and modern clients retain single-message operation.

- Synthetic MCP origin checks and Claude package generation reject private,
  link-local and loopback IP literals, including IPv4-mapped IPv6. Claude
  packaging creates missing parent folders while still refusing to overwrite an
  existing package.

### Added

- Assistant submission drafts include scope-matched fictional review cases,
  recording outlines and draft release notes. Claude packages bundle their icon
  and listing links, with a prepared GitHub plugin source folder. ChatGPT CIMD
  packages always request refresh access as a base scope. Publication still
  requires live reviewer acceptance and the provider's approval process.

- Hosted/self-hosted assistant setup and bounded pilot guidance, with explicit
  real-client provisioning gates, consent, disconnect/rollback and a private
  measurement template. Real-household and hosted pilot results remain pending.
  See [setup](docs/MCP_SETUP.md) and [pilot plan](docs/MCP_PILOT.md).

- Local operator MCP client provisioning with a database-free preview, exact-plan
  confirmation, public ChatGPT/Claude/Gemini profile restrictions, private session-file
  input and exclusive attempt receipts. Registration does not grant member access;
  no real pilot or production provisioning is claimed. See
  [operator procedure](docs/MCP_PROVISIONING.md).

- Provider-risk disclosure and informed opt-in retain Gemini as a supported pilot
  choice instead of a blanket real-data ban. Gemini consent explains required
  Keep Activity, possible training/human review and retention. ChatGPT and Claude
  receive their own settings guidance; all three require a separate settings-review
  acknowledgment before approval. **Consent policy v3
  requires fresh consent for prior-policy MCP grants after upgrade**; ordinary
  sessions and Google connections are unaffected. No schema migration or live
  household deployment is included.

- Synthetic-only Gemini evaluation setup and portable skill import folder, with
  exact-callback registration guards. Private consumer OAuth, five reads, refresh
  rotation, scope refusal and the installed briefing are verified; product
  disconnect revokes the grant and refresh credentials. These receipts remain
  synthetic; the separate WHO-478 informed-consent policy permits a reviewed
  native-data pilot. See [Gemini evaluation](docs/MCP_GEMINI.md).

- Stateless MCP compatibility for 2025-era clients through the existing scoped
  gateway, alongside modern requests, with bearer and revocation checks shared
  across both formats. Discovery advertises refresh support, which still requires
  explicit member consent.

- Claude private evaluation package using the shared read-only briefing skill,
  with explicit public-client OAuth setup and an isolated public HTTPS synthetic
  lab. Claude Pro web OAuth, five reads, refresh rotation, reduced-scope refusal,
  reauthorization, disconnect and the installed combined-plugin briefing passed. Broader
  rollout remains separate.
  See [Claude evaluation](docs/MCP_CLAUDE.md).

- Private MCP client package generator and optional isolated synthetic ChatGPT
  evaluation lab. Includes a real OAuth/read/refresh/disconnect smoke and copies
  the shared briefing skill. Private synthetic ChatGPT OAuth, reads, reconnect,
  disconnect and a separately installed Work briefing passed. Combined private
  package import/installation also passed after normalizing registered-server IDs. See
  [ChatGPT evaluation](docs/MCP_CHATGPT.md).

- Portable household briefing skill source for connected read-only MCP clients,
  with household-local dates, record links, bounded retrieval and explicit missing
  coverage. Includes installation/version/removal guidance and synthetic reference
  cases. Private synthetic ChatGPT standalone-skill acceptance is documented;
  other clients and live-household rollout remain separate. See [briefing skill](docs/MCP_BRIEFING_SKILL.md).

- Dedicated MCP authorization/isolation CI acceptance using disposable PostgreSQL
  and HTTPS, covering single/self-hosted and shared/hosted application boundaries,
  concurrent tenant context, read side effects, hostile content, redaction and
  resource limits. See [security acceptance](docs/MCP_SECURITY_ACCEPTANCE.md).

- Opt-in read-only MCP tools for persisted shopping items, chores and explicitly
  selected notes, shared by self-hosted and hosted deployments. Reads enforce live
  member scope/module/record access, use bounded signed pagination and leave domain
  state and notifications unchanged. Linked/embedded note text is explicitly omitted.
  No migration or new configuration; feature remains off pending client/pilot
  acceptance. See [read tool contracts](docs/MCP_READ_TOOLS.md).

- Opt-in MCP gateway for hosted and self-hosted installations, with a private
  connection-context tool, live permission checks, shared rate/concurrency limits,
  bounded requests/results and metadata-only activity retention. Requires migration
  `0104_mcp_gateway`, refreshed application-role grants and coordinated API/worker
  upgrade. Feature remains disabled pending domain-tool/client acceptance; see
  [MCP gateway setup](docs/MCP_GATEWAY.md).

- Opt-in delegated OAuth authorization foundation for assistant integrations on both
  self-hosted and hosted deployments: scoped consent, PKCE, rotating refresh tokens,
  immutable household/member grants and immediate connection/membership revocation.
  Disabled by default; domain MCP tools are not yet available. Requires
  migration `0103_mcp_authorization` and the updated application-role grants; see
  [MCP authorization setup](docs/MCP_AUTHORIZATION.md).
- Personal AI connection consent and settings for self-hosted and hosted deployments:
  explicit note selection, adult/privacy consent, private connection listing, reduced
  permissions and disconnect. Security controls remain available in hosted read-only
  mode. The integration stays disabled by default pending gateway/client acceptance;
  see [AI connection controls](docs/MCP_CONNECTIONS.md).

### Fixed

- OAuth browser navigation behind hosted and self-hosted reverse proxies keeps
  the public app origin when opening consent, preserving signed queries and cookies
  while rejecting foreign and network-path redirect targets.

- MCP requests routed through Next now preserve the public Host when connecting
  to an internal API hostname, retaining canonical-origin checks and bearer-only
  forwarding without browser cookies.

## [0.11.3] - 2026-10-21

Upgrades from v0.11.2 require migration `0102_calendar_delete_outbox` and a coordinated
API/worker upgrade. Use the documented deployment scripts; no new dependencies or
environment variables are required. Existing Withings readings need no re-import.

### Fixed

- Scheduled vitals checks combine nearby Withings cuff and watch entries, including
  readings imported after a check was logged. Today shows average BP with all original
  readings and timestamps available, prefers pulse recorded with BP over watch pulse,
  and the log labels each contributing entry.

- Bidirectional Google Calendar deletion retains a durable, household-scoped outbox
  intent after the local event is removed; retries accept already-absent events and
  do not reimport pending deletions. Requires migration `0102_calendar_delete_outbox`
  and a coordinated API/worker upgrade. Deployment scripts pause API and worker
  before the schema change; failed migration checks leave them stopped for recovery.
- Creating an event from a selected calendar time range preserves its end time and
  end date instead of resetting it to 10 AM. Form and API reject empty/reversed
  time ranges, and default one-hour Google events roll correctly across midnight.
- Calendar exports retry durable pending work every minute. Provider failures remain
  visible with actionable errors, pending changes are counted, and sync feedback
  follows completion or failure instead of leaving a permanent request message.

- Bidirectional Calendar sync keeps sending edits to events originally created in
  Domi Ops after their first successful Google push, subject to connection ownership
  and sync mode.
- Saving a non-recurring local event after linking its calendar or enabling
  bidirectional sync queues its first Google creation, including moves into a
  linked calendar. Historical events are not bulk-exported automatically.
- Calendar sync confirmation says "Sync requested" so it does not imply a finished
  request is still queued; the live progress indicator reports actual job state.
- Queued Calendar pushes validate the event's current destination and serialize
  with moves, preventing stale work from exporting newer contents to a former
  calendar. Superseded outbox entries are discarded.
- Saves made during the first Google export retain their later edits instead of
  being stranded behind a create intent whose Google event already exists.

## [0.11.2] - 2026-10-19

No new migrations, environment changes or dependencies when upgrading from v0.11.1.

### Fixed

- Withings history imports group the period selector with Import history on
  mobile and desktop, separately from Sync now, and explain each action.
- Report export controls distinguish cloud documents, file download formats and
  printing; school transcript controls separate the selected student from all-student
  downloads. Calendar creation destination stays labeled on mobile.
- School transcript exports use the student selected on screen, and expense exports
  retain the Household/Me filter instead of always exporting household totals.
- Report previews ignore superseded responses, keeping downloads and printing tied
  to the current format and filters when requests finish out of order.

## [0.11.1] - 2026-10-19

### Fixed

- Include workspace-local dependencies in the production worker image so its
  Sentry dependency resolves and background jobs can start. The image build now
  verifies that the worker can import Sentry from its runtime location.

## [0.11.0] - 2026-10-19

Requires `npm run db:migrate` (migrations 0098-0101); the hosted release workflow
applies them automatically. Back up and complete the billing/storage preflight in
`docs/HOSTED_LAUNCH_ACCEPTANCE.md` before deployment. Review legacy Stripe identities,
subscription periods, file ACLs and storage accounting; reissue unfinished upload
URLs. Deploy the updated OAuth flow before recording the Google verification video.
Google approval and the remaining hosted launch acceptance checks are separate.

### Changed

- Updated the Hono Node server adapter to 2.1.5 and ESLint to 10.12.0.

- Updated the remaining maintenance dependencies and node-gyp 13 together.
  Source development uses Node 22.22.2+; Drizzle's shared override matches the
  workspace update so the auth adapter resolves the same ORM version.

- Updated the web Sentry SDK to v11 with explicit collection opt-outs, including
  queue arguments; diagnostic error details and attachments remain scrubbed.

- Updated React, Tiptap, Better Auth, Nodemailer, BullMQ, Driver.js, the S3
  presigner and Capacitor Android together, keeping shared React/editor packages
  aligned. Routine Dependabot patch/minor updates are grouped; major upgrades
  stay separate.

### Fixed

- Production web startup waits for the API and its database readiness check,
  avoiding proxy connection failures while the API is still starting.

- Local hosted QA attempts every cleanup and resource finalizer after teardown
  failures, retains their errors, and reports success only after cleanup finishes.
  Restore storage prefixes are independent; failed object deletions do not skip
  later objects or pages.

- Local hosted QA waits for storage readiness, rolls back failed provider seeding,
  retries failed simulated checkout webhooks, and removes worker-check fixtures
  between runs.

- Subscription trial and cancellation dates use the household timezone on both
  server and browser, preventing hydration errors and inconsistent billing dates.

- Hosted billing provisions one household under concurrent delivery, records durable
  checkout identities before provider calls, handles subscription expiry/payment
  recovery and cancels losing duplicate purchases. Owners can manage billing and
  restart a canceled subscription without a second trial; account deletion protects
  active household billing and last ownership.
- Native purchase/restore checks current owner and billing provider before opening
  the store, and refuses purchases when webhook product/app allowlists are missing.
  A missing selected interval cannot charge a different package.
- The hosted production template includes the standalone calendar without requiring
  optional Google credentials.
- Nested database scopes restore the caller's tenant/privilege settings. Goals and
  recurring bills now have tenant policies and parent-reference checks. School
  enrollment includes its first/last household calendar date.
- Generated files use atomic storage accounting; external snapshot/conversion
  downloads reject private networks and enforce redirect, time and byte limits.
- Missing object-storage credentials cannot silently release file quota or erase
  upload provenance during deletion and cleanup.
- Optional product metrics omit raw errors and record paths, clear queued data and
  rotate browser identity on opt-out, and keep feedback identity separate. Sentry
  transport omits private payloads and attachments. New identity access/refresh
  tokens are encrypted; provider ID tokens are discarded after verification.
- Browser uploads are private, single-use, bound to the household and uploader, and
  counted against storage using the bytes the server receives. School attachments
  reject arbitrary Drive and cross-household object keys. Active uploaded documents
  download with sandbox and nosniff headers instead of running on the app origin.
- Health organizer integration tests own their fixtures and clean up exact IDs,
  preventing parallel runs from deleting another suite's organizer plans.

### Added

- Isolated local hosted QA lab with synthetic households, real authentication/RLS,
  private files, captured email, simulated signed billing events, browser journeys,
  worker execution and encrypted archive restore checks. Ownership guards confine
  reset to the lab; optional testing credentials enable manual provider acceptance.

- Verified-email adult invitations, private join links, revocation, removal of
  access without deleting history, and same-identity reinvitation.
- Encrypted household/file archives with per-transfer keys and tested restore into
  an empty self-host instance; existing reports remain permission-limited.
- Draft course reuse and selected-assignment date previews with household-timezone
  shifts, stale-preview checks and protection for submitted work.
- School/Health first-task onboarding, parent/student/caregiver demo entry,
  Cloud-first marketing and mobile navigation, accurate privacy/integration copy,
  and an opted-in aggregate activation report with small-cohort suppression.

### Operations

- Migration 0098 records browser upload provenance. Deploy migration and API together;
  request new URLs for unfinished uploads. See `docs/UPLOAD_STORAGE_MAINTENANCE.md`
  for abandoned upload cleanup and review of legacy public School object ACLs.
- Deploy migrations 0099-0101 with the API/auth/web/worker changes. Reconcile legacy
  file bytes/provenance and provider periods before launch. See
  `docs/HOSTED_LAUNCH_ACCEPTANCE.md` for payment, retention, device, demo and Google
  gates. Optional Calendar scopes are narrowed; record the verification video only
  after the deployed request matches the updated script. No provider approval or
  production maintenance is implied by these local changes.

## [0.10.1] - 2026-10-16

Health report navigation, medication/vitals comparisons and loading-state fixes. No migrations, new environment variables or manual steps.

### Fixed

- Health report types after Medication list now keep their selection and open the matching report instead of resetting to Events. Older report requests cannot overwrite a newer selection or flash a stale error.
- Page, report, chart and panel loads use accessible skeleton placeholders, including missing Reports, Goals and school records route fallbacks. Health's route fallback no longer starts live data requests with an empty roster.

### Changed

- Trends is available from both Health and Reports. Vitals and daily medication doses share a date axis, with medication filters, seven-, fourteen- and thirty-day timeline windows, and a day inspector for readings, taken/skipped/missed/pending doses, dose times and medication changes. Individual readings remain visible, and before/after comparisons describe available data without attributing cause.
- Trends shows medication adherence bars and a medication-change timeline, with activity, sleep and other charts in cards. Raw data is folded into bounded expandable tables. Medication-only history no longer shows an empty trends message.

## [0.10.0] - 2026-10-15

Withings steps and sleep, Reconnect, and the vitals and medications report (requires `npm run db:migrate`, migrations 0095 to 0097; the hosted deploy applies them automatically). No new environment variables and no manual steps. Sleep needs a linked Withings watch; if it stays empty after connecting, reconnecting once may be needed (see [docs/WITHINGS.md](docs/WITHINGS.md)).

### Added

- **Reconnect for a Withings link** (WHO-463). A revoked link, or one made before workouts were supported, used to need unlink and connect again. **Reconnect** now renews it in place: new tokens and permissions, same history window and sync position, nothing imported twice. Signing in to a different Withings account is refused and changes nothing. No migration, no new environment variables.

- **Medication changes on the vitals trend charts** (WHO-460). The Trends tab and the Health report now draw a dashed marker on each person's vitals chart where one of their medications started, stopped, paused or resumed, with a table of the average reading in the 14 days before and after each change and the medication's adherence for the range beside it. The comparison describes what happened next to the change; it does not say the medication caused it. Dose changes are not shown: editing a dose overwrites it and keeps no history. No migration, no new environment variables.

- **Daily steps from a Withings watch** (WHO-465). A linked ScanWatch (or the phone's step count in the Withings app) now brings in a day's steps, distance, active minutes and calories, and the Health Trends tab charts the steps per person. A phone and a watch reporting the same day are not added together: the watch's count is used. It needs no new permission beyond the activity access workouts already ask for. Requires `npm run db:migrate` (migration 0096; the hosted deploy applies it automatically). No new environment variables.

- **Sleep from a Withings watch** (WHO-466). A linked ScanWatch or sleep mat now brings in each night's sleep (time asleep, time in bed, deep, REM and light sleep, time awake, and the Withings score), and the Health Trends tab charts it per person. If a night shows up from two sources, the longer sleep is shown instead of adding them. The first import goes back at most a year. Requires `npm run db:migrate` (migration 0097; the hosted deploy applies it automatically). No new environment variables. If sleep does not appear after connecting, reconnecting the watch may be needed; see [docs/WITHINGS.md](docs/WITHINGS.md).

### Fixed

- **Withings workouts have their own sync watermark** (WHO-462). Workout pulls reused the blood pressure watermark minus a day, which would skip a workout if Withings' two clocks drifted apart by more than that. The link now remembers the newest workout change it has seen and resumes from there. Requires `npm run db:migrate` (migration 0095, one nullable column; the hosted deploy applies it automatically). No new environment variables.

- **Hosted deploys no longer fill the droplet's disk** (WHO-464). `deploy/deploy-hosted.sh` only pruned dangling layers, so tagged images from old releases piled up until a pull failed with "no space left on device". It now removes old Domi Ops images before pulling (keeping what is running), refuses to pull with less than 8 GB free, and after the restart keeps only the current and previous build. See [deploy/HOSTED_OPS.md](deploy/HOSTED_OPS.md). No migration, no new required environment variables.

### Changed

- `npm run dev` through Turborepo now builds workspace dependencies first, like `build`, `lint`, `typecheck` and `test` already do.

- **Dependency updates.** Next.js and eslint-config-next 16.4.0, firebase 12.19 (the version the native sign-in plugin supports; 13 is not yet), and a batch of patch bumps: AWS S3 client, isomorphic-dompurify 4.5, Playwright 1.64, Turborepo 2.11.7 and the Capacitor packages. No behaviour change intended.

## [0.9.0] - 2026-10-15

Withings blood pressure cuff and watch sync (requires `npm run db:migrate`, migration 0094; the hosted deploy applies it automatically). Set `WITHINGS_CLIENT_ID` and `WITHINGS_CLIENT_SECRET` to turn it on; no manual steps otherwise. Self-hosters can also set `DB_POOL_MAX`.

### Added

- **Withings watch data: workouts, blood oxygen, temperature and pulse** (WHO-461). A linked Withings watch (ScanWatch) now brings its workouts in as exercise entries (activity, duration, distance, calories) and its blood oxygen, body temperature and spot heart rate as vitals entries, alongside blood pressure. The connect step now also asks for activity access; a link made earlier keeps working for readings and the panel says how to add workouts (unlink and connect again). Steps, daily activity and sleep are not imported yet. See [docs/WITHINGS.md](docs/WITHINGS.md).

- **A reading that missed a scheduled check is offered for it** (WHO-458). A reading only filled a check on its own within 30 minutes of its time, so one taken earlier or later (a Withings cuff reading at 5:24 AM for an 8:00 AM check, or between two checks) sat in the log with the check still open. Now the check offers it inline on the Today tab, "Use this reading for this check?" with the time and values, and Attach links it. An early reading with no other check near it is offered to the next check; one between two checks, to the closer. Not this one hides it (remembered on that device). Only fixed-time checks, only readings that match what the check asks for, and only ones you can open. No migration, no new environment variables.

### Fixed

- **Vitals trends show the time of each reading** (WHO-459). The Trends tab and the Health report labelled readings by date only, so a morning and an evening blood pressure on the same day looked alike. The table now shows date and time (in the household's time zone), the chart tooltip says when each point was taken, and same-day readings are ordered by time.

- **Connecting Withings no longer times out while you sign up or subscribe to Withings+** (WHO-457). The sign-in had to finish within 10 minutes, which is not enough when you also have to create an account, subscribe to Withings+ and sign in again. It now has 30 minutes. No migration, no new environment variables.

### Changed

- **Withings+ disclosure** (WHO-455). Withings now requires a Withings+ membership for Withings accounts created after October 12, 2026 to share data with apps on its Start for Free API plan (Enterprise plans can be exempt for specific uses); older accounts are unaffected. The cuff panel says so, the failed-connect message points to it, the marketing FAQ and Health page mention it, and the terms note that connected services can need their own paid plan. No price is quoted. No migration, no new environment variables.

### Changed

- **Privacy policy and terms cover Withings** (WHO-452). The privacy policy lists Withings as an optional processor and describes what is imported, what is (not) sent, how to disconnect and what stays after unlinking, and the terms gain a short "Connected services" section (separate services, connect only accounts you may, not a medical device). Last-updated date moved to October 13, 2026.
- **Marketing site mentions the Withings cuff** (WHO-452). The Health page gains a "Blood pressure without the typing" section and a Withings FAQ entry, the blood pressure reminder answer points to it, and the home page health list has a line for it. The "not a medical record system" note now also says not a medical device.

### Fixed

- **The site could stop responding after a burst of page loads** (WHO-456). Every signed-in request holds one database connection while it runs, and the session check inside it asked for a second connection from the same pool of ten. When ten or more requests arrived at once (a phone prefetching every menu link right after a redeploy), each held one and waited for another, so every request, including the health check, hung until the API was restarted while CPU and memory sat idle. Sign-in and the setup check now use their own pool, so a request that holds a connection never waits on the pool it holds. Also adds `DB_POOL_MAX` to change the pool size (default 10). No migration.

- **Health access checks now stay inside the household** (WHO-454). The shared check behind most health routes let any owner or admin through for any member id, including one from a different household, so each route had to guard that itself (WHO-402). It now confirms the member is in the caller's household before the admin shortcut applies. Nothing was readable or writable across households before, since each query is scoped to the caller's household and row level security backs that up; this closes the gap for routes added later. No migration, no new environment variables.

### Added

- **Withings blood pressure cuff sync** (WHO-452, WHO-453). A person can be connected to a Withings account from a new "Blood pressure cuff (Withings)" panel at the top of Health, Checks (and the same panel on Settings and Profile, next to MyAllyFile), and readings from a Withings cuff are imported as ordinary vitals entries: new ones within seconds of the cuff syncing (Withings notifies Domi Ops, and the worker pulls), plus the history from before the link, over a window you choose at connect time (last 30 or 90 days, a year, or everything Withings has). The panel shows each person's state (importing history, connected, disconnected, needs attention), with Sync now, Import history again over a new window, and Unlink. Scheduled blood pressure checks pick the readings up through the usual 30 minute window, so a slot fills in by itself. Deleting an imported reading keeps it deleted, and unlinking then reconnecting the same Withings account imports nothing twice. Readings Withings can't attribute to one person (a shared cuff) are left out until they are assigned. A reading deleted or edited inside the Withings app is not changed in Domi Ops. Who can connect a cuff follows scheduled checks: the person, or anyone with `events: write` on them. Needs a Withings developer app per deployment. **Migration `0094`** adds two tables (requires `npm run db:migrate`; the hosted tag deploy runs it). **New optional environment variables** `WITHINGS_CLIENT_ID` and `WITHINGS_CLIENT_SECRET`; unset, the feature is off and the panel does not appear. See [docs/WITHINGS.md](docs/WITHINGS.md).

## [0.8.4] - 2026-10-09

Refreshes the public site's screenshots and the demo household. No app behavior changes, no migrations, no new environment variables.

### Changed

- **Marketing screenshots show the real product**. The gradebook shot now captures the loaded table instead of the loading skeleton, the "Getting started" checklist no longer covers the dashboard, and every light and dark shot is recaptured with the current "Domi Ops" branding. Adds a health Trends shot.
- **Richer demo household.** The demo now seeds three weighted classes with about 15 assignments of mixed status, medications with two weeks of dose history, appointments, a sick day, vitals and a fuller calendar week. The school term follows the current school year. The daily demo reset picks this up on its next run.
- **The screenshot capture script fails loudly** if it cannot dismiss onboarding, rather than saving a covered dashboard.

## [0.8.3] - 2026-10-07

Repairs Google sign-in, which stopped working for people who had signed in with Google before 0.8.1. **Includes one migration, `0093`** (repairs duplicate Google account rows and adds a unique index). Self-hosters run `npm run db:migrate`; the hosted tag deploy runs it itself. No new environment variables.

### Fixed

- **Google sign-in sent people straight back to the login page** (WHO-449). Better Auth 1.7.0 to 1.7.2 could quietly leave two rows for one person's Google account, and 1.7.3 and later refuse to sign in an account that has two. After the 0.8.1 upgrade those people picked their Google account and landed on a bare login page with no message. **Migration `0093`** keeps one row per person and Google account (the one Better Auth wrote itself, then the one holding a refresh token, then the newest) and adds a unique index so it cannot happen again. The index is added only when no two different people share one provider account: in that case the migration leaves those rows alone, warns, and skips the index, and you resolve them by hand. A failed sign-in now lands on the login page with a message (and a short code to pass on) instead of a silent bounce. Requires `npm run db:migrate`; the hosted tag deploy runs it.

## [0.8.2] - 2026-10-07

Medication forms, editing a medication without leaving organizer setup, a clearer filling screen and a much shorter medications page. **Includes one migration, `0092`** (one column on `health_medications`; every existing medication stays a pill). Self-hosters run `npm run db:migrate`; the hosted tag deploy runs it itself. No new environment variables.

### Added

- **IV and other non-pill medications stay out of pill organizers** (WHO-445). A medication now has a form: pill (the default), IV, injection, liquid or other. Only pills are placed in an organizer; the others no longer get flagged for a missing pill amount and show under "left out" as not a pill. Reminders, refills and the supply estimate work as before. Set it on the medication's edit screen. **Migration `0092`** adds one column; every existing medication stays a pill (requires `npm run db:migrate`; the hosted tag deploy runs it).
- **Edit a medication from the organizer and supply screens** (WHO-446). The pills step, the filling panel and each supply card have an Edit medication button that opens the usual editor on top, so a dosage saved as "600 mg" can become 2 x 300 mg without leaving the setup. Amounts typed but not saved stay put, and an open filling session asks for its usual review of what changed.
- **A question before finishing or stopping a filling session with medications left** (WHO-444, WHO-440). Once something is filled, both dialogs name the medications not fully filled, say the next session will not offer those days, and offer Keep filling. Nothing is decided for you.

### Changed

- **A shorter medications page** (WHO-447). Groups, medications, the pill organizer, supplies and pharmacies now fold away, and what you choose is remembered in your browser. Supplies and pharmacies start folded with a one-line summary ("2 need a refill", "1 pharmacy"), and a Jump to row at the top takes you to any section, opening it first. A link or notice that points at a refill or a fill appointment opens its section by itself. On a phone the page went from about ten screens to five, on a laptop from about six to four.

### Fixed

- **"Filled so far" on the filling screen** (WHO-439) no longer lists days an earlier session filled next to "0 days of 31". Those read "Already filled before this session" on their own line.

## [0.8.1] - 2026-10-07

Two fixes on top of 0.8.0: the web app no longer floods Sentry with a Node warning, and Better Auth is updated to 1.7.7 (security fixes). **No migrations**, no new environment variables, nothing to do on upgrade. If you serve the web app without a proxy in front, see the compression note below.

### Fixed

- **Sentry quota eaten by a Node warning** (WHO-438). Every request that went through the web app to `/api` made Node print "11 close listeners added to [ServerResponse]", and Sentry counted each one as an error: about 5,000 a day, which used up the monthly allowance. The cause was Next's own response compression stacking listeners on the proxied response, so compression is now off in the web app (the Caddy examples already compress with gzip and zstd; if you serve the web app with no proxy in front, add one). Node process warnings are also no longer reported to Sentry as errors from the web app, API and worker; they stay in the container logs. The notice board no longer asks for the same lists several times in a row when you switch back to a tab (a push still refreshes it at once) and the web app is tested for it.

### Changed

- **Better Auth 1.7.7** (WHO-442). Security fixes, among them a critical account takeover through Magic Link sign-in (which Domi Ops does not use). From 1.7.3 Better Auth matches a sign-in account on provider and account id again and no longer reads the `issuer` column that 1.7.0 to 1.7.2 required, so Domi Ops stops writing it. The column stays in `ba_accounts` (nullable, unindexed, ignored); no migration and nothing to do on upgrade. A new integration test signs in through Better Auth against a hand-inserted credential account, the shape the setup, checkout and seed code create.

## [0.8.0] - 2026-10-06

Fill a pill organizer, keep track of when each medication runs out, and ask for refills in time: pharmacies, a supply estimate you confirm, a Requested and Received refill workflow, pill organizers with a guided filling session, fill appointments, calendar and dashboard presence, and reminders. Supply is an estimate, never a live pill count. **Includes five migrations, `0087` to `0091`** (requires `npm run db:migrate`; no other manual steps: no new environment variables, and reminders use the existing health reminders setting). The hosted deploy applies them automatically. `0091` also narrows what the worker can read across households. See [docs/MEDICATION_SUPPLY.md](docs/MEDICATION_SUPPLY.md).

### Added

- **Groundwork for medication supply, pharmacies and pill organizers** (WHO-413, WHO-414, no screen yet). New tables for a shared pharmacy directory, a per-medication supply estimate (the first date it runs out, which you confirm; dose logs never change it), the history of every estimate, refill requests, and a per-person default for how many days before running out to be reminded. All household-scoped and encrypted like the rest of the health data. It also adds the tables behind pill organizers: a plan per person with named compartments, a map from each dose time to a compartment, pill quantities per dose (in exact quarters), the recurring fill appointment and what happened to each one, and filling sessions that record the date range filled for each medication. **Migrations `0087` and `0088`** (require `npm run db:migrate`; no manual steps).
- **Pills per dose on medications** (WHO-417, API only). Creating or editing a medication can now say how many pills go in each dose time (`doseQuantities`, e.g. `{ "08:00": 1.5 }`), in quarter-pill steps, for the pill organizer to use. Medications report which scheduled times have no quantity yet and which quantities are left over after a schedule change. Nothing else about the medication endpoints changes.
- **Pharmacy directory** (WHO-418, API only). `/api/health/pharmacies` lists, creates, edits, archives and restores the household's shared pharmacies (name, address, phone, website, notes, all encrypted). Owners, admins and adult members can change it, and so can a child who has medications write access to someone; any other child can read it. Each pharmacy shows only the medications you can already see, so it never reveals a private one. Archiving a pharmacy that visible medications use asks for confirmation and keeps their link. Up to 100 pharmacies per household.
- **Medication supply estimate, pharmacy and refill lead time** (WHO-419, API only). `PUT /api/health/medications/:id/supply` sets how many days of pills are kept outside the organizers, adds what the organizers still hold, and saves the first date the medication runs out, with a dated history of every estimate. `dryRun` previews the result without saving. If the organizers have a gap, the server asks for the total you have on hand instead of guessing. The same request can assign or clear one pharmacy and set a per-medication refill lead time; `GET`/`PUT /api/health/supply-settings/:memberId` sets a person's default (7 days if unset). Medication responses gain optional `supply` (run-out date, days remaining today, refill state and deadline, whether a resumed medication needs its estimate confirmed) and `pharmacy`; existing fields are unchanged. Edits need the medication's current `version` and can carry a key so a retried request is not applied twice. **Migration `0089`** (one column; requires `npm run db:migrate`).
- **Refill workflow** (WHO-420, API only). `POST /api/health/medications/:id/supply/request` marks a refill Requested (who and when are recorded; asking again changes nothing) and `POST .../supply/receive` takes the new total days in hand outside the organizers, adds what the organizers still hold, replaces the estimate with a dated "receipt" entry and closes the request. A Requested refill stays until it is received. `GET /api/health/refills` lists what needs attention grouped by pharmacy (with a group for medications that have none), soonest deadline first, limited to medications the caller can already see; `?all=true` lists everything with supply information and `?memberId=` narrows to one person. Paused or deleted medications are refused. No migration.
- **Pharmacies on the Health page** (WHO-421). The Medications tab has a Pharmacies card: add, edit, archive and restore the household's pharmacies, with a "show archived" toggle, how many current medications use each (only ones you can already see), and one-tap call, website and map links. Archiving a pharmacy that medications use asks first and keeps their link. Adding or editing a medication has an optional Pharmacy picker, including adding a new pharmacy on the spot. People without permission to change pharmacies see the list without the add, edit and archive buttons.
- **Supplies on the Health page** (WHO-422). The Medications tab has a Supplies card for the selected person: every medication grouped by pharmacy, most urgent first, with OK, Needs refill, Requested or Overdue, the run-out date, days left, the date to refill by and how long ago a refill was requested. "Set supply" takes the days of pills kept outside the organizers and shows the run-out date as you type; if the organizers have a gap it asks for the total you have in hand. It also sets the pharmacy and a per-medication reminder lead time. "Mark requested", "Mark received" (new total, with a preview) and "Clear request" move a refill along, and the person's default lead time can be changed from the card. Medication rows show a small supply chip. People who can't change a medication see its status without the buttons. The API gains `DELETE /api/health/medications/:id/supply/request` to clear a request.
- **First-run supply setup and resume prompts** (WHO-423). When a person has medications with no supply estimate, the Supplies card offers "Set up supply": one list of those medications with a days-on-hand field and a pharmacy for each (or one pharmacy for all), saved as separate updates. Blank rows are skipped, a row that saved drops off the list, and anything left over is still there next time, so stopping halfway is safe. "Not now" hides the offer for that person in that browser. Resuming a paused medication whose estimate predates the pause now asks whether the estimate is still right, lets you replace it, or lets you decide later (a Confirm estimate button stays on the card). The card also explains that supply is an estimate you confirm, not live inventory.
- **Pill organizer plans** (WHO-424, API only). `/api/health/organizers` creates, reads, changes and archives the one plan per person that says how they fill an organizer: how often (every N days from a start date, or on a day of the month, where 29 to 31 mean the last day of a shorter month), how many days a fill covers (31 by default), the reminder time, named compartments (four by default, up to eight, reorderable), which compartment each dose time goes in (with a one-request shortcut that sends all of a group's times to one compartment), and who is reminded (the person setting it up by default; each must be able to read the person's medications). The plan also reports what is still missing before filling can be guided: dose times with no compartment, doses with no pill quantity, and medications the organizer does not guide. Changes need the plan's current version, so two people editing at once cannot overwrite each other. Archiving keeps history and is refused while a filling session is open. No migration.
- **Fill appointments and their outcomes** (WHO-425, API only). `/api/health/organizers/:planId/appointments` lists a plan's fill appointments (computed from its schedule, never stored, up to twelve ahead) and lets you say what happened to each: done, skipped, missed, moved to another day (only that appointment moves, the schedule never shifts), or back to pending, with a note, before or after the day. An appointment counts as done on its own once its day ends if a filling session was finished that day or the next, or at once if the session was started from it; otherwise it shows as overdue. Skipping, missing or moving one reports what that affects: how far the pills already in the organizers last, which medications would go without before the next fill, and their earliest refill deadlines, with the options to start a session or reschedule. "Resolve" records that you have dealt with it so it stops being flagged. Every change is kept in the appointment's history, repeating the same answer is harmless, and changes need the version you saw so two people cannot overwrite each other. Days are the household's own, so the 23- and 25-hour days when clocks change are handled. Changing a plan's schedule or start day starts the appointments from today on afresh (earlier ones keep their history). No migration.
- **Pill organizer filling sessions** (WHO-426, API only). `/api/health/organizers/:planId/sessions` starts a filling session (one open at a time per plan, shared by everyone filling it, from an appointment or on its own), working out where each pill goes from the schedule, pill quantities and compartments and keeping that as an encrypted snapshot. Each medication is saved as soon as it is filled: the days covered, how many days of pills are left outside the organizers and a key, in one step that also saves the new supply estimate and its history entry. Sending the same fill twice records it once; two caregivers can work one session, with a clash answered by the current state to retry from. Shorter coverage when supply is short is allowed and can be topped up later; overlapping fills merge, and a gap asks for the total you have on hand. A preview shows the run-out date before anything is saved. If the schedule, pill quantities or compartments change mid-session, further filling waits until the change is reviewed (what changed is listed) and what was already filled is never thrown away. A medication's latest fill can be undone, which restores the supply estimate it replaced when nothing has changed it since. Sessions can be finished (no dose records are created) or abandoned (what was filled still counts), and the next one starts where the last stopped. Only your own medications are shown to you. No migration.
- **Pill organizer setup** (WHO-427). The Medications tab has a Pill organizer card for each person, with a step-by-step setup: how often it is filled (every so many days or on a day of the month) and for how many days, and the reminder time; the compartments (four to begin with, renamed, reordered, added up to eight); which compartment each dose time goes in, with one tap for groups named like the compartments (Morning, Lunch, Supper, Night) or any group on request; how many pills go in at each time, typed as you would say it (1, 1½, 3/4, ¼) or nudged a quarter at a time, with the dosage shown for reference and never used to fill the number in; and who is reminded. The card lists what is still missing (times with no compartment, medications with no pill amount, what is left out and why) with a Fix button that opens the right step, and says when it is ready to fill. Changing the setup while a filling session is open explains that the session will ask for a review. People who can see the organizer but not change it get the details without the buttons.
- **Filling screen** (WHO-428). A pill organizer that is ready to fill gets a Start filling button (Continue filling, with how far along, when a session is open). The filling screen starts a session from the day after the organizer is already filled to, for the number of days one fill covers, and keeps your place across a refresh and on another phone or browser. Pick any medication from a searchable list that shows each once with To fill, Partly filled or Filled (and what is still to do), or narrow it to what is left. The one you pick shows its name, dosage and instructions, the pills for the whole fill, a box per compartment with how many go in, and under it each dose time and amount with the days it applies to (long lists of days open with one tap). Saving takes the days you filled (fewer when the pills run short, with the empty days named and a tick to confirm, and the rest offered next time), then how many days are left outside the organizers, and shows the estimated run-out date before anything is saved; when the organizers have a gap it asks for the total days in hand. Each medication is saved as soon as it is done. If someone else changed the session first, the screen reloads it and says so instead of overwriting. Finishing shows what was filled and what was left, and creates no dose records. On a phone the next step and Save stay at the bottom of the screen within thumb reach.
- **Review, undo, stop and fill appointments** (WHO-429). If the schedule, a pill amount or a compartment changes while a filling session is open, the screen says what changed (which medications, how many doses, example days, compartments renamed, added or removed) and pauses saving until you take the new instructions; what was already filled stays filled. A medication's last save can be undone from its screen, which puts the supply estimate back when nothing has changed it since (and says so when it could not). A session can be stopped, with a confirmation that what was filled stays counted. The organizer card lists its fill appointments: what needs attention first (overdue, skipped or missed and not dealt with), then what is coming up and the earlier ones. Opening one lets you mark it done, skipped, missed, moved to another day (only that appointment moves, never the schedule) or not yet, with a note and its history, and shows what that affects: when pills next go in, how long the organizers last, which medications would go without pills before the next fill and when their refills are due. From there you can start a filling session for that appointment, move it, or say you have dealt with it.
- **Fill appointments and refill deadlines on the calendar** (WHO-430, API only). The calendar feed gains a `health_supply` kind: one all-day chip for each pill organizer fill appointment still to do (coming up, today, or overdue and not dealt with; done, skipped and missed ones are gone and a moved one sits on its new day) and one on each medication's refill deadline (a requested refill stays, marked, until it is received). Appointments show for people who may read the person's medications; deadlines for people who can see the medication, so a private medication's deadline stays private. Each chip lists the person and the organizer's caregivers who may see it, so the calendar's person filter keeps it, and links to the appointment or the supply record. They follow the existing medication overlay setting, with no new one. The web app shows them as ordinary read-only events until the next change gives them their own look.
- **Fill and refill chips, and links that open the right place** (WHO-431). Fill appointments and refill deadlines get their own look on the calendar (an organizer or bottle mark and a blue colour) in the week, day, month and agenda views and on the dashboard. In the month view a day's refills collapse into one chip ("3 refills due"). They hide and show with the Medications switch in the calendar filters and the person filter keeps them for the person and their caregivers. A fill chip opens that person's pill organizer with the appointment open, ready to start filling; a refill chip opens their Supplies with that medication marked. The dashboard's Health tile now says how many refills are due and lists them after what is waiting today. Fill chips also carry the person in their link (API).
- **Fill and refill reminders** (WHO-432, WHO-433). Pill organizer fills and medication refills now remind you. A fill reminder goes at the organizer's reminder time on the appointment's day while it is still to do (not done, skipped, missed, dealt with, or covered by a finished filling session; a moved appointment reminds on its new day). A refill reminder goes at 9:00 on the day a medication's refill is due, or at once when the estimate was entered inside the lead time; once a refill is requested it goes quiet, with a single "still waiting" nudge two days before the supply runs out. Nothing goes for a paused, deleted or finished medication or an estimate waiting to be confirmed after a pause, and a new estimate replaces the old one's pending reminder. A reminder that came due while the worker was down goes on its next scan, once, and an old missed fill is let go after three days. Reminders go to the people selected on the organizer (or the person, when they have no organizer), each checked for access at the moment of sending: someone who lost access to the person's medications, or who cannot see a private medication, gets nothing. Everyone gets an inbox notice and a push goes to their devices where their health reminders setting is on, with no new setting; those about someone else start with their name. Each notice opens the appointment or the supply record. One job per household runs every five minutes, and every reminder is claimed in a table with a unique index before it is sent, so a retry or a second worker cannot send it twice.
- **Tenant isolation matrix for pharmacies, supply and organizers** (WHO-434). Hosted deployments: migration 0091 (run `npm run db:migrate`) takes the worker's cross-household read away from fourteen of the sixteen tables this feature added; only the scheduler's tick still reads organizer plans and supply estimates across households, and the reminder job itself runs inside one household. New tests cover the reminder bookkeeping tables and what the worker can and cannot reach, and `docs/HOSTED_TENANT_TESTS.md` lists every case (isolation, read-only access, revoked caregivers, private medications, cross-household references) with where it is tested. `docs/HOSTED_RLS.md` lists the new tables.
- **Docs and FAQ for organizers, supply and pharmacies** (WHO-436). `docs/MEDICATION_SUPPLY.md` is the reference (the estimate and its arithmetic, the refill workflow, organizers, filling sessions and the review gate, appointments, reminders and how they are sent once, limits, code map, tests, known gaps), linked from the runbook; the FAQ and the Health page now say what the feature does and, plainly, that supply is an estimate you confirm and not a live count. **Upgrading:** this set of changes adds migrations 0087 to 0091 (supply, organizers, a write key, reminder bookkeeping, and narrower worker access). Self-hosters run `npm run db:migrate`; the hosted tag deploy runs them itself.
- **Share cards for links** (WHO-405). The marketing site and the app now carry a 1200x630 share card (logo, headline and current screens) and Open Graph and Twitter tags, with per-page titles and URLs. The Health page has its own card. The app builds its absolute image URL from the request, so it is right behind any proxy or custom domain. Cards live in `public/og` and can be rebuilt with `scripts/og`.

### Changed

- **Dependency updates** (batched from Dependabot). Stripe SDK 22 to 23 and BullMQ 5 to 6 (major versions; Domi Ops uses none of the removed APIs, and the job queue was exercised against a real Redis), plus Hono 4.13.12 (fixes an XSS advisory in `hono/jsx`, which we do not use, and removes a second, older copy), sharp, nodemailer, drizzle-kit and the Tiptap editor packages. Self-hosters: BullMQ 6 needs `ioredis` installed explicitly, which the images already do. No configuration changes.
- **Lint works again** (WHO-409). `next lint` was removed in Next 16, so lint had silently stopped running. `apps/web` and `apps/www` now run ESLint directly (`npm run lint`, also a CI step). It reports 0 errors; the React Compiler advisories it raises about existing code are warnings for now.
- **Deleted checks are labelled in the adherence report** (WHO-412). A check you deleted keeps the history it earned before it was deleted, and now shows as "Ally BP (deleted)" in the By check table, the list of skipped and missed times, and the exports, so a report for the doctor does not leave anyone wondering about a check that no longer exists.

### Fixed

- **Calendar person filter keeps medication doses and health events** (WHO-411). Filtering the calendar by a person ("For Sofia") could hide that person's own medication doses, medication group doses and health events, because those chips did not say who they were for. They do now, matching scheduled health checks.
- **Calendar filter bar could crash when calendars load late** (WHO-409). The filter bar returned early before one of its hooks ran, so if the calendar list arrived after the first render React would throw "rendered more hooks than during the previous render". The hook now runs first. Found by turning lint back on.

## [0.7.0] - 2026-10-05

Scheduled health checks: recurring prompts to log blood pressure, weight, pain, meals or exercise, with reminders, groups, a Checks tab, dashboard and calendar presence, and reports. **Includes two migrations, `0085` and `0086`** (requires `npm run db:migrate`; no manual steps). The hosted deploy applies them automatically. See [docs/HEALTH_CHECKS.md](docs/HEALTH_CHECKS.md).

### Changed

- **Log sheets start clean** (WHO-391). Opening a log sheet for a check, or moving to the next check in a Log next walk, no longer briefly shows the previous sheet's values or default rows before the check's template loads.
- **Health check limits and a faster lookup** (WHO-394). Times on a check or group must be real clock times ("25:00" and "noon" are refused with a clear message instead of being half-accepted), repeats are folded away, and a day can have at most 48 of them. Reminder lead times are whole minutes from 0 to a week, at most 10 per time. A person can have up to 100 checks and 50 groups, far more than anyone needs, so one person's setup can't slow down everyone's reminders. Looking up one person's entries of one kind in a date range, which the reminders, the Today tab, the calendar, the dashboard and the new reports all do, now uses an index instead of reading the household's whole health history (**migration `0086`**, requires `npm run db:migrate`; no manual steps).

### Added

- **Edit and "counts for" on health checks** (WHO-391). An answered row on the Today tab now has an Edit button that opens the reading that answered it, and the Log tab says "Counts for Ally BP · 12:00 PM" on any entry that answers a scheduled check. The Health reports subtitle now mentions every report.
- **Scheduled health checks reference** (WHO-395). New `docs/HEALTH_CHECKS.md` covers how checks, groups, reminders, push buttons, reports and limits work, and where the code lives.
- **Reports for scheduled health checks** (WHO-393). Two new reports on the Health reports page, each with a date range and a person filter, and the same Export (preview, download as CSV, JSON or YAML, print, Drive or Google Docs) as the others. **Check adherence** shows how many scheduled times were done, skipped or missed, as a percentage done out of due, with a row per check and a list of every skipped or missed time. A time only counts once it has an outcome (one still ahead isn't held against anyone), days before a check was set up aren't counted, and paused stretches don't produce times. **Blood pressure** lists every reading in the range per person, whether it came from a scheduled check or was logged by hand, with the average, lowest and highest, and averages for morning, afternoon and evening, to hand to a doctor. It only reports the numbers.
- **Health checks on the dashboard and the calendar** (WHO-392). The Health tile on the dashboard now lists today's scheduled checks that are still waiting next to the doses ("2 checks", or "3 to do" with doses), turns to a warning once one is more than half an hour late, and says "3 of 4 checks done today" when everything is answered. The calendar shows each waiting check as a violet chip that opens the log sheet for that time: a chip per time in the week and day views, a group's covered times as one chip with the group's name, and a single "BP ×3" per day in the month view so a check taken four times a day doesn't fill the cell. Answered times disappear, late ones stay, and a new check doesn't show unanswered chips on days before it was set up. Checks follow the existing "scheduled medication doses" calendar setting (now labelled "…and health checks"), and can be hidden from the calendar's Filters menu as "Health checks".
- **Groups of health checks** (WHO-390). On the Checks tab, a new Groups section bundles one person's checks so they get one reminder ("Morning: BP, weight, pain") instead of one each. A group has a name, its own times, optional days and dates, reminder lead times, and who can see it; the setup sheet offers the checks already scheduled at the group's times with an "Add all" shortcut. On the Today tab the checks a group covers appear together under it ("Afternoon · 1:00 PM, 1 of 3 done"), each in its own state, with a "Log next" button that opens each waiting check's log sheet one after another ("Log all" when none is done yet). At times the group doesn't cover, a check still shows on its own. Deleting or pausing a group puts its checks back to reminding and showing individually.
- **Set up and manage health checks** (WHO-389). A new Checks tab on the Health page lists every scheduled check you can see, grouped by person, with New check, Edit, Pause or Resume, and Delete for the people you can log for. The setup sheet picks who it's for and what should be logged (vitals, food, pain, exercise, symptom or other), with options that fit the kind: the readings to prompt for (with a "Blood pressure + heart rate" shortcut), body regions to start with, or a usual activity. The schedule is the same editor as medications, plus choosing which days of the week, with optional start and end dates (a gentle note that monitoring checks usually have an end date), how long before each time to be reminded, and who it's visible to. Who it's for and what's logged can't be changed after it's created.
- **Health checks on the Today tab** (WHO-391, first part). A person's scheduled checks now show on the Health page's Today tab ("My checks", "Sofia's checks"): each time with where it stands (upcoming, due, overdue, done, skipped), and for the checks you can log for, Log, Skip and Undo. Log opens the right sheet already set up for the check, such as only the blood pressure and heart rate rows, and marks the time done however early or late you take it. Done times show what was recorded ("BP 128/82"). Tapping a check reminder, or its Log now button, opens that time's log sheet directly, and a group reminder shows and highlights that group's checks.
- **Skip a health check from its reminder** (WHO-388, no screen yet). A health check reminder now has "Log now" and "Skip" buttons on devices that show them. Skip marks that time as skipped without opening the app. It never replaces a time that has since been logged, answered by a reading, or skipped, it only works for people who can still log for that person, and it reads the schedule in the device's own time zone. "Log now", or tapping the notification, opens the health page at that time (iPhone web apps have no buttons and use that). Logging a check from the notification still needs the log screen.
- **One reminder for a group of health checks** (WHO-387, no screen yet). A check group sends a single
  notification like "Morning: BP, Pain, Weight" instead of one per check, at the group's times. Only the
  checks still waiting are listed, so if the blood pressure is already logged the reminder is about the
  rest, and the group stays quiet once everything is answered. A check covered by its group no longer
  sends its own reminder for that time, but keeps its other times; a paused check drops out of the group,
  and a paused group hands its checks back to their own reminders. A group with an interval schedule keeps
  one clock for all its checks. The notification opens `/health?checkGroup=…`, which has no screen yet.
- **Reminders for scheduled health checks** (WHO-386, no screen yet). Every five minutes Domi Ops checks
  each person's health checks and sends a notification to them and to any caregiver who can log for
  them, at the time you set (or earlier, if you chose to be reminded in advance), on each device in
  that device's own time zone. A check that was already logged, from the check or from the Log tab,
  gets no reminder. A slot still unlogged half an hour later gets one gentle "hasn't been logged
  yet" nudge. Paused and deleted checks stay quiet. It uses your existing health reminder setting.
- **Undo or change a logged health check** (WHO-385, API only). A logged slot can be switched between
  done and skipped, pointed at a different entry, moved to another slot, given a note, or undone so it
  reads open again. Undoing keeps the reading itself unless you ask to delete it too, and that is
  refused while another check relies on it. Deleting a reading, changing what kind of entry it is, or
  handing it to someone else now also reopens any check slot it was completing, instead of leaving a
  slot marked done with nothing behind it. There is no screen for it yet.
- **Where each health check stands** (WHO-384, API only). `GET /api/health/checks/slots` reports every
  slot of the checks you can see as done, skipped, due, overdue or upcoming. If someone logs a reading
  from the Log tab instead of through the check, it still completes the slot it is within 30 minutes
  of (closest slot first, and a reading only ever counts once), as long as it is for the same person,
  the same kind of entry and, for vitals, holds the metrics the check asks for. A slot that was
  skipped on purpose stays skipped. Paused and deleted checks have no slots. There is no screen for it
  yet, so there is no visible change.
- **Marking a health check done or skipped** (WHO-383, API only). `POST /api/health/checks/:id/log`
  records one slot of a check by linking the entry that completes it, or by skipping it. A slot
  counts as done however early or late the entry was taken. The entry has to be for the same person
  and the same kind of thing the check asks for (a pain entry cannot complete a blood pressure
  check), and one entry cannot tick two slots of the same check. Logging a slot again replaces the
  earlier answer. There is no screen for it yet, so there is no visible change.
- **Scheduled health checks API** (WHO-382). `/api/health/checks` and `/api/health/check-groups`
  create, edit, pause and delete "log vitals / pain / food / exercise at these times" checks and bundle
  them into groups, with the same schedules, privacy and sharing as medications. Anyone with write
  access to a person's health events can manage their checks. A check is for one person and one kind
  of entry, and those two cannot be changed afterwards. There is no screen for it yet, so there is no
  visible change.
- **Database groundwork for scheduled health checks** (WHO-379, WHO-380). New tables for recurring
  "log vitals / pain / food / exercise at these times" checks, their groups, pauses, completion
  log and reminder bookkeeping, all isolated per household. Nothing uses them yet, so there is no
  visible change. **Migration `0085`** (requires `npm run db:migrate`; no manual steps).

### Fixed

- **One household's problem can no longer stop everyone else's reminders** (WHO-404). Calendar, chore,
  chore digest, school, budget and drive storage reminders now run as one job per household instead of
  one sweep across all of them, the same way medication and health check reminders already do. Each job
  can only see its own household's data. No action needed.
- **Caregivers now get medication reminders on hosted Domi Ops** (WHO-403). The reminder worker could not
  read who has been given permission to log doses for someone, so on the hosted service only the person
  themselves was reminded and their caregivers silently were not. Self-hosted installs were not
  affected. Medication and health check reminders now run as one job per household, so one household's
  problem can no longer stop everyone else's reminders, and each job can only see its own household's data.
- **Health records can no longer be attached to a person in another household** (WHO-402). An
  owner or admin could create a medication, health event, medication group or MyAllyFile link
  for a member id belonging to a different household, or move an existing medication or event
  onto one. These now answer "member not found", the same whether or not the person exists.
  It needed a signed-in owner or admin and the other person's id, and it exposed no data, but it
  could leave records pointing across households.

### Changed

- **Medication reminders and the calendar's dose chips now share one schedule engine** (WHO-381).
  Nothing changes on screen. It is groundwork for scheduled health checks, so a repeating
  "take vitals at 8, 12, 4 and 8" schedule behaves exactly like a medication's. A schedule saved
  with garbled times is now ignored instead of producing odd reminders.

## [0.6.1] - 2026-10-01

### Changed

- **MyAllyFile sync moved to Settings and now covers every medication** (WHO-364). The link card
  that was on the Medications tab now lives under **Settings** (and **Profile**, for your own),
  one row per person you manage. Linking copies all of that person's current medications, with
  switches for as-needed, over-the-counter and paused ones. The per-medication ticks are gone.
  **Migration `0084`** (requires `npm run db:migrate`; no manual steps) drops the opt-in table.

## [0.6.0] - 2026-10-01

### Added

- **Keep a MyAllyFile emergency profile in sync with your medications** (WHO-356, 357, 359, 363).
  On the Medications tab, link a household member to their [MyAllyFile](https://myallyfile.com)
  profile with a one-time code, tick the medications to share, and Domi Ops copies them to the
  profile whenever they change (name, dose, instructions, schedule type, paused). It is one way
  only, nothing is read back, and unlinking removes the synced medications from MyAllyFile.
  Needs a MyAllyFile Plus or Pro plan. On by default for hosted Cloud; self-hosters opt in with
  `MYALLYFILE_API_BASE`. **Migration `0083`** adds `health_myallyfile_links` and
  `health_medication_myallyfile_sync`. Design: [ADR 006](docs/adr/006-myallyfile-med-sync.md).

## [0.5.1] - 2026-10-01

### Fixed

- School → Due this week / Overdue showed due dates in UTC for students and other members
  who aren't household admins (a 10:30 PM Sunday deadline in Chicago read as 3:30 AM Monday).
  They now use the household's time zone for everyone, as does the Health page (WHO-343).
- Drive: on a self-hosted install with `DRIVE_PUBLIC_SHARES_ENABLED=false`, members who aren't
  admins still saw a share-link button that failed. It's now hidden for everyone (WHO-343).

## [0.5.0] - 2026-09-30

### Added

- **Grading queue and submission alerts for teachers.** A new **To grade** page under School lists
  every turned-in assignment still waiting on a grade, across all the classes you teach (or all
  classes, for household admins), oldest first, with late and resubmitted flags. The School
  landing page has a matching **To grade** tile. Teachers, parents and aides on a class also get a
  notification when a student turns work in (resubmits notify again). It follows the existing
  school push setting under Profile.
- **Homeschool records: school days, hours, and transcripts** (WHO-347). A new **Records** page
  under School is built for how homeschool actually works: no roll call. Tap the days school
  happened on a calendar (or "Today was a school day" / "Mark this week"), for one student or all
  of them at once. A day also counts on its own when you log hours or a class marks it. Set a
  days-of-instruction target (like 180) to see progress. Log instruction hours as you go, then
  open a printable **transcript**: courses by term with credits, percent, grade, term and
  cumulative GPA, plus days of instruction and hours. Per-class attendance is still there on class
  pages, marked optional, for co-op or outside classes. Classes have a new **Credits** field
  (1 = a full-year course). Students see only their own; parents and teachers write.
- **Choose your own grade scale** (WHO-347). There's no universal standard, so transcripts use
  one you pick: presets for plain A-F (90/80/70/60), plus/minus, and 7-point, or a custom scale
  with your own cutoffs, labels, GPA points, and the percent that earns credit. The transcript
  prints the scale it used. *(requires `npm run db:migrate` (`0080`-`0082`))*

### Changed

- **Hosted releases now apply database migrations automatically** (WHO-354). The tag-triggered
  deploy runs `deploy-hosted.sh --migrate`, reading the admin database URL from the droplet's
  `~/.bashrc` (it is never stored in GitHub). If a migration fails, the old containers keep running.
  Self-hosters are unaffected: the API image still migrates on boot.
- **Founder teaser on the landing page** (WHO-350): a short "Built by a homeschooling family" section
  with a photo and a link to the Our story page.
- **Marketing site now leads with homeschool and health** (WHO-346): new hero ("The household hub
  for homeschool families"), demo-first calls to action with trial and price up front, dedicated
  School and Health sections, a homeschool-parent day timeline, and audience keywords in the page
  title and social preview. Updated once school days, hours, and transcripts shipped, so the FAQ
  and `/homeschool` describe them (and their limits) instead of listing them as coming soon.
- **`/homeschool` and `/health` pages** (WHO-346): audience pages with their own feature lists,
  screenshots, FAQ, and an honest "what's not here yet" block. New FAQ entries (kid logins,
  attendance and transcripts, curriculum, health record access), FAQ structured data, a sitemap,
  and robots.txt.
- **Records screenshots on `/homeschool`** (WHO-346): the school days calendar and a printable
  transcript, captured from the demo household. The capture script can now reuse an installed
  browser (`PLAYWRIGHT_CHANNEL=msedge`) instead of downloading one.
- **Our story page** (WHO-346): a short founder story at `/about`, linked from the header and footer.

### Fixed

- **Docker image publishing works with Node 24 again** (WHO-351). Restored two missing optional
  dependency entries in the lockfile that npm 11 requires; Node 22 CI had accepted the incomplete
  lockfile. CI now builds all five production Docker images before merge.

- **Class roster no longer shows the wrong enrollment date** (WHO-349). A student enrolled late in
  the evening could show "Enrolled Sep 30" briefly and then "Sep 29" (or make the page redraw
  itself), because the date was read in the server's timezone instead of your household's. It now
  uses the household timezone everywhere on the roster.

- **A tab left open no longer shows stale data** (WHO-348). Come back to a tab after a minute or
  more and the page re-fetches and redraws with current data, so changes from another device or
  family member appear without a manual reload. It holds off while a dialog is open or something
  is half-typed (anything you typed since the page loaded), and never runs on the in-app test
  taker or editor.

### Security

- **Dependency security updates** (WHO-351). Next.js is now 16.3.8, which fixes a critical remote code
  execution issue in `next/og`; `undici`, `brace-expansion`, `ip-address`, and `dompurify` are updated
  to patched versions. Routine bumps ride along (Drizzle, Tailwind Merge, Lucide, web-vitals,
  react-colorful, the AWS presigner, Turborepo). No migrations and no behavior changes.

## [0.4.0] - 2026-09-29

### Added

- **Edit a logged dose** (WHO-340): forgot to tap Taken until later? On Health → Today, a
  logged dose has **Edit** next to Undo, and dose rows in the Log tab open the same editor.
  Set when it was actually taken (and Taken/Skipped for scheduled doses). For medications on
  an interval ("every 4 hours"), the next dose recalculates from the edited time. An as-needed
  dose's "Took …" entry moves with it.
- **Pause and resume medications** (WHO-338): each medication on the Medications tab has a
  **Pause** button. A paused med keeps its settings and groups but sends no reminders and
  drops out of Today, the calendar, and a group's "Take all"; **Resume** brings it back.
  Adherence reports skip the days a med was paused instead of counting them as missed.
  Deleting a medication now keeps its dose history. *(requires `npm run db:migrate`
  (`0079_health_medication_pauses`); meds that were already disabled count as paused from
  their last edit.)*
- **Excuse a student from an assignment** (WHO-335): on School → Overdue, each student who
  still owes the work has an **Excuse** button, and the assignment page's Student work panel
  has **Excuse / Un-excuse**. Excused work isn't missing or overdue, stays out of averages, and
  sends no reminders. Work a student already turned in can't be excused. *(requires
  `npm run db:migrate` (`0078_submission_excused`); no other manual steps.)*
- **Recurring bills** on the Expenses page (WHO-334): add rent, subscriptions, or insurance
  once (weekly, every 2 weeks, monthly, every 3 months, or yearly) and each one posts to
  expenses on its due date, in the household's time zone, counting toward budgets. Bills can
  be edited, paused, or removed; posted expenses carry a "Bill" tag and stay when a bill is
  removed. The section shows what's due in the next 30 days. *(requires `npm run db:migrate`
  (`0077_expense_recurring`); no other manual steps.)*
- Calendar events (WHO-330):
  - Repeat **yearly** (birthdays, anniversaries), **every N** days/weeks/months/years, and end
    the repeat on a date or after a number of times.
  - A **Location** field, synced with Google Calendar both ways.
  - **Who's it for**: tag household members on an event. The agenda shows them, and the
    calendar toolbar can filter to one person's events.
  *(requires `npm run db:migrate` (`0076_calendar_event_location_attendees`); no other manual
  steps.)*

- Goals & Rewards (WHO-333):
  - Goals can say what they count ("books", "miles") and carry an optional target date;
    progress reads "12 / 20 books · Target Dec 31". *(requires `npm run db:migrate`
    (`0075_goal_unit_target_date`); no other manual steps.)*
  - Owners and admins can create a reward right from a milestone's reward picker instead of
    leaving the goal form for the Rewards tab.
  - A **Goals** report in Reports: goals in progress and completed, progress per goal, and
    reward claims with their status. Exportable like the other reports.

### Changed

- Health times for members who aren't household admins now use the household's time zone
  instead of UTC (WHO-340): the default date on a new health event, and the new dose editor.
- **Log vitals** starts with blood pressure and heart rate only (WHO-341). Temperature, Blood
  oxygen, and Weight are one-tap chips under the readings, so a sick-day temperature doesn't
  need the metric dropdown. The same chips appear when editing a Vitals event.
- **Health Today tab** (WHO-344), for whichever person is selected under "Doses for":
  - **Logged today** groups doses the way the pending list does: one block per scheduled
    time ("12:01 PM · 2 MEDS"), earliest first, with as-needed doses in their own block at the
    end. A single dose keeps its "for 8:00 AM" note instead of a header.
  - **Events** logged that day (vitals, exercise, pain, meals, appointments) show under the
    doses in their own section, oldest first. Tap one to open it. Medication events are left
    out since the doses are already listed.
  - **Vitals / Exercise / Pain / Meal** quick-log buttons moved from the Log tab to Today, so
    logging doesn't take a tab switch. They appear only if you can log events for that person
    (after **Managing {name}** when it isn't you), and the sheet is fixed to that person. The
    Log tab keeps the type filters and **Add event**.
  No migration and no manual steps.
- "Today" everywhere in the app is the household's day, not your device's (WHO-336): due
  labels, overdue counts, default dates on new events, expenses, and bills, the calendar's today
  highlight and current-time line, and weekly report ranges. Nothing changes when your device
  and household share a timezone; a member traveling in another zone now sees the same day as
  the chores, shopping, and bills the server posts.
- School overdue triage (WHO-335): **School → Overdue** and the dashboard School tile count
  work per student, using the gradebook's rules. Anything turned in, graded, or closed is no
  longer "overdue", and each row says which students still owe it. Teachers and admins can
  select overdue assignments and **Close** them in bulk to clear stale work.
- Faster page loads (WHO-335): the rich-text editor, the markdown renderer, and the Sentry SDK
  now load only when a page needs them, instead of on every page. JavaScript per page drops
  about 70%: the dashboard from ~394 KB to ~122 KB gzipped, and the sign-in page from ~341 KB
  to ~71 KB.
- Calendar recurring events (WHO-330): "every 2 weeks" no longer drifts off its week when the
  calendar catches up, "repeat 5 times" stops at 5, and a monthly event on the 31st skips
  shorter months instead of sliding to the 3rd. Overnight and multi-day repeating events keep
  their length on every occurrence instead of all ending on the first one's end date.
- Editing a Google-synced event's title or location now pushes to Google, not just time
  changes (WHO-330).
- Weekly reports cover the whole week (Mon–Sun) instead of stopping at Friday, which
  silently dropped anything due on a weekend (WHO-333).
- Expenses: the add-expense row says "Spent by …" for the member picker and shows `$` on the
  amount (WHO-333).
- Recurring chores no longer stay stuck on a date that passed months ago (WHO-328). When a
  chore's next occurrence arrives while the current one is still open, it moves to the latest
  occurrence and counts the ones that passed ("Missed 3×"). A daily chore is at most a day
  overdue; a weekly one stays overdue until the next week's occurrence. *(requires
  `npm run db:migrate` (`0074_chore_missed_count`); no other manual steps.)*
- Chores: "Redemption quest" is now **Catch-up bonus** (same karma, with a tooltip), and the
  overdue push reads "Chore overdue". Due dates read "Due today", "Due Fri, Sep 25", or
  "Overdue · Tue, Jul 7" instead of `2026-07-07`; the assignee shows with a person icon and
  tags render as `#tag`, so tags, people, and status no longer look alike (WHO-328).
- Calendar polish (WHO-329):
  - The desktop month view shows up to three event titles per day, with times and colors,
    plus "+N more". Smaller month views show a real count instead of a "•••" capped at three.
  - Week and day views highlight today's column and draw a current-time line.
  - Health entries on the calendar render as short markers instead of hour-long blocks, and
    vitals read "Vitals · 135/90 · HR 65" instead of "BP systolic, BP diastolic, Heart rate".
  - New event form: a real time-zone picker instead of a free-text box, color swatches, a
    labeled Repeat control, and new events start in the calendar's default category.
- Polish from the dogfood walkthrough (WHO-332):
  - Drive:
    - The upload / add-link form is tucked behind a button, so files are what you see first.
      Drag-and-drop still works anywhere on the page.
    - Files pinned inside folders show in a "Pinned in folders" strip at the Drive root.
    - A folder with subfolders but no files no longer says "Drive is empty".
  - Shopping:
    - Adding an item is always visible instead of hidden behind "Add item".
    - The cart's button reads "Done shopping", which saves the trip.
  - Notices:
    - The panel opens on whichever tab has the unread items.
    - Reminder alerts for things more than 12 hours past no longer keep the badge lit.
    - Calendar reminders read "starts in 3 hours" instead of "3 hour(s)".
    - Same-day medication reminders show just the time instead of the full date and year.
  - Timestamps across Notes, Drive, Goals, and calendar sync status read "Sep 22, 5:23 PM"
    instead of including seconds. They're also formatted in the browser, which removes a
    source of hydration errors.
  - Settings → Integrations flags Google Calendar sync as "Sync stalled" after two days
    without a successful sync, instead of silently showing a months-old "Last sync".
  - Profile: the delete-account section moved to the bottom of the page.
- Health, from the dogfood walkthrough (WHO-331):
  - The dashboard Health tile says whose dose it is ("Lunch Meds · Ally") when it isn't yours.
  - Past-due doses on the Health Today tab are marked **Overdue** with a red border, matching
    the dashboard.
  - Trends shows blood pressure as one chart with systolic and diastolic lines. Vitals charts
    scale the Y axis to the data, so SpO₂ at 97–99% isn't a flat line at the top of a 0–100
    axis, and a date with several readings is labeled once.
  - The Log tab now includes scheduled dose logs ("Took Effexor · Dose"), interleaved by time
    with health events. Before, it only showed as-needed doses, which create their own "Took"
    events. Nothing is migrated; the Log reads both.
  - Vitals entries read "Vitals" with a compact summary ("BP 135/90 · HR 65 · SpO₂ 98%")
    instead of "BP systolic, BP diastolic, Heart rate" and a long label list.
### Fixed

- Health permissions: a household-visible health event, medication, or medication group could
  be edited by any household member through the API, even without write access to that
  person's health. Editing now needs the same access as deleting: the creator, the person it's
  about, an owner/admin, or someone granted write access on the Sharing page (WHO-339).
- Medications in a group can be edited again from the Medications tab. Each group card lists
  its meds with dosage, schedule, and an Edit button; the WHO-302 merge had left them as
  plain labels, reachable only through a notification deep link (WHO-337).
- A malformed id in an API request (e.g. `/api/calendar/events/not-a-uuid`, or a bad
  `calendarId` on create or move) returns 400 `invalid_input` instead of a 500 (WHO-336).
- **Editing a calendar event wiped its drive buffers** (WHO-336). The calendar dropped the
  buffer minutes when loading events, so the edit sheet showed them empty and saving cleared
  them. The same drop hid event locations and "who it's for" and broke the member filter.
- **Expenses flooded the server with requests** (WHO-336): the category field re-queried
  suggestions after every response, about 120 requests in a few seconds on `/expenses`. The same
  field on chores, shopping, and bills is fixed too.
- School assignment page: the Due badge read "DueMon, Sep 21" (a missing space since the
  hydration fix), and an excused student showed as "turned in" and "Overdue" (WHO-335).
- Phone layout: two- and three-column report tables no longer scroll sideways, and the goal
  sheet's "Add reward" button no longer wraps onto two lines (WHO-335).
- School dates on the class, gradebook, assignment, and reports pages no longer render in UTC
  on the server and then flip to local time, which caused React hydration errors (WHO-335).
- The School API's assignment, material, and upload routes now return 403 when the School
  module is off for the household, like the class routes already did (WHO-335).
- Expenses reject a malformed date instead of storing it (WHO-334).
- **Calendar event permissions (WHO-330):** editing, deleting, or duplicating an event now
  requires write access to its calendar. Before, a household member with an event's id could
  change or delete events on someone else's private calendar, and an edit could overwrite
  internal fields (including the event's household) or move it to a calendar they can't write.
- The "Set up your household calendar" banner no longer flashes on every Calendar page load
  while calendars are still loading, and the page no longer fetches events twice on open
  (WHO-329).
- Settings showed "0 B used" for Drive storage on installs that imported HomeHub files. The
  importer stored every file as 0 bytes with a generic content type and never counted it
  toward the quota. New imports record real sizes. *(Installs that already imported: run
  `node packages/import-homehub/scripts/backfill-file-sizes.mjs` once. See
  `.cursor/runbook/04_CURRENT_STATE.md`. No migration.)* (WHO-332)
- Health Trends no longer plots different household members' vitals on one line (WHO-327). The
  Trends tab has a Member picker (defaults to you), and the health report's "All members" view
  now keeps each person's readings in their own labeled series.
- Dates now follow the household timezone instead of the server's UTC clock (WHO-327):
  recurring chores and shopping items no longer appear a day early in the evening, a chore
  finished on its due date after 7 PM Central no longer counts as late, expense budgets no
  longer roll into next month early on the last evening of a month, and the School overdue /
  due-this-week list shows due times in local time (it could previously show the wrong day). In
  the browser, the dashboard's "today" (which showed tomorrow's calendar events after 7 PM
  Central), chore overdue flags, the default expense date, and report date ranges use your local
  date instead of UTC.
- Event times on the dashboard Calendar tile, Today's schedule, and the calendar Agenda view
  now read "6:00 PM" instead of raw values like `18:00:00` (WHO-327).
- Bulleted and numbered lists in notes, notices, and event descriptions render their bullets
  and numbers again (WHO-327).
- Goals can be chosen in Profile → Dashboard tiles; previously, saving any tile preference hid
  the Goals tile permanently (WHO-327).

## [0.3.0] - 2026-09-23

### Added

- **Goals & Rewards module** (WHO-322): new optional household module — creator-defined ordered
  milestones per goal (threshold + title + optional linked reward; the final milestone is the
  goal's completion, no separate target field), manual progress logging (amount + note), and a
  household reward catalog with claim → owner/admin approve/deny redemption flow. `/goals` page
  with Goals / Rewards / Approvals tabs; dashboard glance tile. Auto-progress from chores/health/
  school is a follow-up (WHO-323/324/325) — this phase only wires `sourceType: "manual"`, but the
  schema already reserves `sourceType`/`sourceEventType` for them. *(requires `npm run db:migrate`
  (`0073_goals_rewards`); self-hosters get the module on by default via `MODULES_ENABLED`.)*
- Health OTC medications (WHO-319): new schedule kind **`otc`** — as-needed logging like PRN
  (`scheduled_at` null), Today quick-log inclusion, no fixed dose slots. Requires
  `npm run db:migrate` (`0072_med_schedule_otc`).
- Browser + Next.js server Sentry for `apps/web` (`@sentry/nextjs`, WHO-292) — reuses
  runtime `SENTRY_DSN` on the web container; `error.tsx` / `global-error.tsx` report to Sentry.
- Customizable dashboard layout (WHO-313 / WHO-314): each member can drag the section cards
  (glance, schedule, weather, conflict checker, household, month calendar) into their
  own order from **Customize** on the Dashboard title row, pick a 1/2/3 column grid, and
  resize a card across those columns. Saved per member; default 2-col order is unchanged
  until they rearrange. *(WHO-313 requires `npm run db:migrate`; WHO-314 reuses that column.)*
- Capacitor 8 store shell (`apps/mobile`, `appId: app.domiops`) with Bitwarden-style server URL
  picker, `/api/healthz` probe (CapacitorHttp), and remote WebView of live `apps/web` (ADR 005 /
  WHO-287). Native Google + Sign in with Apple idToken exchange, APNs/FCM push (FCM HTTP v1),
  RevenueCat → `household_subscriptions`, Profile account deletion for store compliance
  (WHO-288–291). See `docs/native-mobile-store-spike.md` and `store-assets/CHECKLIST.md`.
- Medication reminder groups: bundle several household medications under one shared schedule so
  recipients get a single consolidated push notification instead of one per medication, plus a
  dedicated `/health/medications` manager page.
- Per-route `loading.tsx` skeletons across the app, matching each page's real layout to avoid a
  layout jump when the real content streams in.
- Issue templates, PR template, Code of Conduct, and this changelog.
- Event type filter on the Health Events tab, matching the filter already available on the
  Events report — previously the only way to narrow the feed by type (WHO-294).
- Exercise and pain tracking in the Health module (WHO-297/298/299): dedicated "Log exercise"
  and "Log pain" quick-log buttons alongside the existing "Log vitals", each opening a
  purpose-built sheet — pain logging taps a front/back body map instead of typing a location.
  Both types are also fully editable via the general "Add event" form for backdating, same as
  vitals already was.
- Exercise and pain report kinds (WHO-301): "Exercise" shows weekly workout volume and a
  by-activity minutes breakdown; "Pain" shows a body-region frequency heatmap (reusing the
  `BodyPainMap` diagram in read-only mode) and severity-over-time per region. Both are
  selectable from the Health reports picker and support the same print/CSV/JSON/YAML export
  as every other health report.
- Schedule Conflict Checker (WHO-308): a dashboard widget that checks a date/time (or range)
  for overlapping calendar events and medication doses due in that window. Overlapping events
  are flagged red; events whose own manually-entered drive-time buffer encroaches on the
  checked window are flagged yellow; meds due in the window are shown as informational only.
  New optional per-event `driveBufferBeforeMinutes`/`driveBufferAfterMinutes` fields (manual
  entry — no maps/geocoding integration, whole minutes from 0 to 1440) are editable from the
  event sheet's "Drive buffer" section and used automatically when that event is checked.
  Buffers aren't supported on recurring events yet. New `GET
  /api/schedule-conflicts/check` endpoint. *(requires `npm run db:migrate`; no other manual
  steps for self-hosters.)*
- Schedule conflict checker ↔ calendar integration (WHO-309): the **New event** sheet can run
  the checker pre-filled from the in-progress date/time/duration (and drive buffers); dashboard
  checker results include **Create event with this time**, which opens `/calendar` with the
  checked window and ad-hoc buffer copied into the create form.

### Changed

- Calendar event create/edit: changing the start time on a timed event now moves the end time
  to one hour later when the end was still the default (or invalid); custom durations are
  preserved when the end was set manually.
- Pain body map (WHO-312): the front chest is now split into left and right so a side can be
  selected, and the back view has a spine region down the middle. The old single `chest` region
  is no longer selectable; existing entries keep their "Chest" label in lists and reports but
  aren't drawn on the map. *(requires `npm run db:migrate`; no other manual steps for
  self-hosters.)*
- Health Events tab renamed to Log, with the type dropdown replaced by filter chips that only
  show types you've actually logged, instead of all nine every time (WHO-300).
- Medication editing consolidated to one place: the Health Medications tab is now the full
  manager (groups, day timeline, schedule editor) instead of a separate quick-edit list that
  linked out to `/health/medications` for anything more. That page is now a redirect back to
  `/health` (WHO-302).
- New Health **Trends** tab: vitals, exercise, and pain charts inline on `/health` instead of
  only in Reports — the same "is BP trending up" gap now closed for exercise volume and pain
  severity too (WHO-303).
- Nutrition tracking: a `food_intake` health event type with one or more food entries per meal
  (name, quantity, calories, protein/carbs/fat) — manual entry only, no food database. Dedicated
  "Log meal" quick-log button alongside Log vitals/exercise/pain, plus full editing via the
  generic "Add event" form for backdating (WHO-304/305). New "Nutrition" report kind (daily
  calorie trend + protein/carbs/fat breakdown) in both the Reports hub and the Health Trends tab
  — same running-totals treatment as vitals/exercise/pain, not just a food journal (WHO-306).
  This closes out Phase 3 of the Health module expansion.
- Split several large files (`apps/api/src/routes/core.ts`, `apps/api/src/routes/school.ts`,
  `HealthPageClient.tsx`, `SchoolClassDetail.tsx`) into focused modules for maintainability.
- Health Today tab's "Logged today" list is now grouped by household member with a collapsible
  header, matching the grouping "Scheduled doses" already had (WHO-295).
- PRN meds on the Health Today tab moved from a card at the bottom of the page to a searchable
  quick-log at the top — type or tap a med to log an as-needed dose in one action instead of
  scrolling past the scheduled dose queue to reach it (WHO-296).

### Fixed

- Health log sheets' "Share with" picker now tracks who you're actually logging for (WHO-326):
  switching the Member dropdown (vitals/exercise/pain/meal/event/medication) no longer leaves the
  previous subject offered — or, if already checked, silently retained — as a share target once
  they become the record's subject. `NoteSharePicker` gained an `excludeMemberIds` prop and prunes
  a now-redundant selection instead of submitting it.
- Dashboard Customize drag no longer scales a small card up to the Today at a glance height
  (WHO-314): the overlay is a compact label, and sortable transforms are translate-only.
- Interval medications with a multi-day cadence (e.g. once every 7 days) no longer reappear every
  morning at the start time; next dose is last taken + interval across days
  (`packages/calendar-sync/src/med-interval-schedule.ts`).
- Calendar med overlays prefer medication **groups** over member meds, omit already-logged doses,
  and keep overdue untaken doses. At-a-glance calendar tile no longer lists meds (health tile does)
  and hides past timed events; dashboard agenda hides past timed events.
- The `/health` page was unreachable in production due to a Caddy routing rule that shadowed it
  with the API's own liveness endpoint.
- Scroll jank on iOS (Safari and Chrome, both WebKit): dropped `backdrop-filter` from the sticky
  header, calendar toolbar, calendar agenda day headers, health sharing bottom bar, and the drive
  drag-and-drop overlay, since WebKit recomputes the blur every scroll frame instead of caching it.
- Hosted checkout no longer forks a signed-in user's account: a signed-in user who finishes
  checkout is attached to their household by their session identity, not the email typed into
  Stripe Checkout, and a repeat checkout by someone who already has a household is sent to the app
  instead of creating a second subscription. A mismatch between the login and the Checkout email
  used to spawn a second account and household that could never reach the app.
- A household member with write access to another member's private health events/medications —
  not just the record's creator — no longer silently clears its shares when editing and saving.
  The API previously only returned real share state to the creator; a non-creator editor saw an
  empty share list and unknowingly overwrote it on save (WHO-293).
- The Health Events "Event type" filter (report + tab) silently dropped Exercise/Pain since
  neither was in the type-label map the filter validates against; both were also missing from
  the report filter's own dropdown options.
