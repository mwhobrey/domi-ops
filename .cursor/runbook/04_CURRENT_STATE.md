# Current state

## v0.15.0 deployed December 11 (recruitment closed)

- Release PR #434 merged green; immutable `v0.15.0` at `6b0951df73e5a6b848efa4734cde763fca14bae2`. Tag workflow `48893292500` published all images and deployed hosted successfully. API/worker/app/demo/marketing images and revision labels verified, API healthy, worker scans running.
- Nine edge admission blocks, in-flight drain and read-only reconciliation of all three saved Stripe sessions passed before deployment. No unresolved creates or replacement subscriptions. Migrations 0111/0112 and restricted app-role re-grant passed (113 migrations total, RLS preserved). Seven households, ten members and 58 sessions preserved at postflight. Standard Checkout reopened after restoring the exact original edge configuration.
- Beta admission, lifecycle notices, recovery messaging, restore guard and recruitment remain off. No purge, control cluster or backup timer enabled; hosted concerns #430/#431 stay deferred by owner. The deployment snapshot is not independent backup/restore verification.
- Desktop/mobile browser smoke and public metadata/sitemap checks pass. Private one-minute fictional-data demos are exported, the original application is unpublished/owner-editor-only with zero responses, and outreach copy is finished as drafts. No invitation/code/post sent. See `docs/releases/0.15.0-hosted-verification.md` and `docs/marketing/FOUNDING_BETA_RECRUITMENT.md`; this verified release supersedes older not-deployed statements below.

## Real sandbox billing verification (launch remains disabled)

- December 11: owner-approved Stripe CLI OAuth restored sandbox API access. The owned loopback-only fixture uses a CLI-backed SDK HTTP transport, actual app routes, a restricted PostgreSQL role and real signed webhooks restricted to synthetic customers. Production and the existing QA stack are untouched.
- Real Checkout exposed two provider errors missed by mocks: default Managed Payments required product tax codes, and Stripe rejects `cancel_at` together with `cancel_at_period_end`, even false. Checkout now explicitly selects standard Stripe billing; deadline/continuation updates send only `cancel_at`. No account-wide Stripe setting changed.
- Monthly and annual card-required signups completed real Checkout, $0 initial invoices, 14-day trials, native webhook provisioning, setup and owner login. Fresh no-card beta admission also provisions correctly; invalid/expired/used/wrong-email codes fail and pending retries reuse their session.
- Final contract inspection found that requiring a payment method still offered non-card alternatives. Standard Checkout now explicitly allows only cards. Fresh actual app-route/Stripe session probes confirm `payment_method_types=[card]`, mandatory collection, $0 today and 14-day/$12-monthly/$120-annual terms; both uncompleted probe sessions were expired. Earlier completed card signup/webhook receipts remain separate.
- Test-clock beta expiry passes with and without a later-attached card: zero payments, writes blocked, authorized reads/report previews/file downloads available and restricted-member private-file access denied. Feedback moves both deadlines to six months total. Explicit annual continuation retains the original trial/charge date; after-expiry reactivation has no new trial. History, real file bytes, members and permissions survive both conversions, with the same household/customer and one active subscription.
- The real paid annual renewal failed twice, then automatic retry paid the same invoice and restored the same subscription through native webhooks. The original failure anchor survived retries. Date-only simulated application time verifies writes/reminders work in grace and stop at 72 hours, reads/exports/files remain available, and recovery suppresses stale reminders and deduplicates the next due reminder. Actual Mailpit captures one owner failure, read-only and recovery notice each. Annual continuation also first charged on its exact quoted date.
- Owner browser verification shows the beta deadline/time zone, annual price, first charge date and unchecked consent with confirmation disabled. Sandbox retries were rechecked: eight Smart Retry attempts within two weeks. No setting changed.
- Initial pre-fix events were replayed with the local fixture signing secret; a separate fresh beta proves native delivery. Clock fixtures seed pending customers. Provider and application clocks are simulated separately, not elapsed wall time or a scheduler soak. Forty regressions and both real-webhook-backed application phases pass. Privacy/recovery readiness remains open. Production beta/recruitment/notices/recovery/purge remain disabled; #430/#431 stay deferred.
- Deployment boundary: first block new requests to `/api/billing/checkout`, `/api/billing/beta/checkout` and `/api/billing/keep/confirm` at every serving edge/replica, then drain in-flight creates before reconciling old pending intents. Keep signed webhooks and reads/exports available. Preserve original customer/session/subscription identities; never rotate keys or create another subscription for an unknown outcome. If any old create is unresolved, keep these admission routes blocked and postpone rollout. Deploy only after reconciliation, verify the new revision and then reopen standard Checkout; beta stays disabled. No such deployment or route block was performed in this verification run.

## Billing acceptance follow-up (beta and recruitment disabled)

- December 10-11: main `adb08f3` passed 40 fresh restricted-role synthetic application checks with no skips (37 billing/beta/access/worker plus three owner notices); both owned PostgreSQL fixtures cleaned up. No production setting changed.
- Stripe test Dashboard provider controls passed paid reactivation without a second trial and failed-renewal/automatic-retry recovery. The same $12 renewal invoice showed five failed activities, then paid after the good test card was restored; the same subscription returned to active. These are provider-only receipts, not application Checkout/webhook or household-preservation acceptance. See `docs/FOUNDING_BETA.md`.
- These earlier Dashboard-only checks are superseded by the application receipts above. Authentication, standard Checkout, beta expiry/extension/conversion and controlled failure/grace/recovery checks pass. Privacy/retention and hosted recovery readiness remain open. Keep beta/recruitment/notices/recovery policy/purge disabled.
- Hosted backup/recovery/monitoring (#430) and independent deletion-record design/restore safeguards (#431) are `hosted-only` and `deferred`, outside self-hosted release scope/blockers. No resources, credentials or host jobs are authorized by those issues.

## Off-host backup preparation (not installed)

- `docs/HOSTED_BACKUP_SETUP.md` contains the concrete approval/provisioning plan: separate managed control cluster (from $15/month), private encrypted cross-region Spaces repository, distinct source read-only/destination keys and a free independent heartbeat monitor. Owner reports no existing monitor. No resources, keys or host jobs created; no schedule, guard, beta or recruitment enabled.
- `deploy/backup` supplies a locked standalone image, private disabled systemd installation and fresh independent ledger login provisioning. The file job uses tmpfs, no swap/core dumps, a 512 MiB limit and a 128 MiB/10,000-object source cap. A 768 MiB host memory headroom check defers rather than competing with the app.
- Local source/retention/operator tests and owned MinIO/PostgreSQL rehearsals verify encryption, read-back, quarantine recovery, identity/password refusal, absolute seven-day selection/pruning and restricted reader/operator credentials. Production configuration, independent password recovery, alert delivery, aging and combined offline ledger replay remain required. Manual database dump rotation and complete privacy erasure remain open.
- December 10 final receipt `ed84776f4189c29a` passed nineteen file controls and four cleanups with 133,169,234 synthetic bytes, using production root/security/tmpfs/resource flags; snapshot peak memory was 365,293,568 bytes under the 512 MiB limit. Two S3 connections/8 MiB restic packs avoid the temporary-space exhaustion found with defaults. `77ffc359aaea53aa` passed nine managed-style ledger controls and owned cleanup. Fifteen source/retention/operator tests pass, including disabled fresh installation, interrupted-prune recovery and suppression of automatic backup retries for monitor-only failure. These are local synthetic receipts, not hosted backup coverage.

## Independent deletion ledger and restore gate (not deployed)

- `docs/DELETION_RESTORE_GUARD.md` describes the independent control cluster, reader/writer roles, support-authorized tombstones, offline replay and rollout boundary. `deploy/deletion-ledger.sql` is separate control-plane setup, never part of an application restore.
- Guard is opt-in after control provisioning; hosted defaults remain off and unrelated releases are not frozen. Enabled deployment runs an uncached preflight before stopping live services. Runtime verifies at startup/every 30 seconds with single-flight; requests/jobs only read cached state. Failed verification or a 90-second stale snapshot blocks access. No expiry purge or beta activation.
- Final synthetic run `f023de7cf4c91a32`: thirteen controls, six cleanups; encrypted file backup restored from disk with current-version read-back checksums; independent ledger survives application restore, actual SELECT-only runtime guard blocks unsafe verification and accepts the clean cached state after replay. Eight ledger cases, six storage tests and five cache tests pass. Hosted provisioning, off-host backups and full privacy erasure remain open.
- Hosted read-only file inspection: zero objects/versions/delete markers/multipart uploads; versioning off; lifecycle/replication denied. Owner confirms no off-host backups: file-recovery readiness gate fails until a job and tested independent copy exist. No production files/settings changed; beta/recruitment stay disabled.

## Founding beta lifecycle (disabled)

- PR #423 contains the gated implementation; no beta changes are deployed, no codes issued, and no invitations sent. `FOUNDING_BETA_ENABLED`, `BILLING_LIFECYCLE_NOTICES_ENABLED` and `RETENTION_RECOVERY_POLICY_ENABLED` default false. Migrations 0111/0112 need admin migration plus app-role re-grant.
- Admission validates an approved-email-bound one-use code before no-card Checkout; webhooks protect both trial/cancellation deadlines before provisioning. Keep this household requires a current owner's explicit price/date consent and preserves the same household; before-expiry conversion uses setup mode, after-expiry reactivation has no trial. Feedback extends both deadlines to six calendar months from original start.
- Stripe Dashboard inspection found test/live Smart Retries up to eight times in two weeks; live card-failure emails off, first failure leaves past due, exhausted retries cancel. Domi Ops retains its separate 72-hour grace and now preserves that cutoff through retries/later cancellation. Notice delivery is at least once across an SMTP-success/DB-failure boundary, not exactly once.
- Restricted-role billing, beta, notice and archive tests pass. December 11 app receipts above cover real sandbox no-charge expiry (including attached card), same-household conversion and failed-renewal/recovery. Grace uses simulated application time and the actual worker wrapper. Privacy and hosted recovery readiness remain separate blockers.
- December 10 read-only host inspection confirms NYC3 Spaces is the deployed storage destination: empty, versioning disabled, lifecycle inspection denied. No backup/rotation job identified in inspected locations. Eleven nonempty manual dumps include ten older than seven days, so seven-day managed PITR does not establish aging of all copies. No remote changes were made.
- The local synthetic retention negative control restores deleted household/file/share data; independent manual fixture-ledger replay removes it and preserves an unrelated control. Production restore enforcement, whole-household deletion, file backup coverage and diagnostic/feedback rotation remain unverified. The rehearsal deliberately exits 2 to keep the production retention gate blocked.
- Earlier Dashboard controls are supplemented by December 11 app Checkout/webhook and same-household conversion receipts above. No deletion-date promise, purge, beta activation or recruitment. See `docs/FOUNDING_BETA.md` and `docs/RETENTION_VERIFICATION.md`.

## Hosted demo attendance reset

- The December 6 live reset log showed `school_instruction_days` inserts rejected by RLS. The outer worker-scan context does not satisfy newer attendance tables' tenant-only policies, rolling back the entire nightly reset.
- `seedDemoContent` now adds the created household's tenant context inside the existing transaction. A hosted integration test seeds full content as a non-bypass role, verifies both students have days/hours, checks context restoration, and verifies another tenant cannot read them. No RLS policy expansion or billing change.
- A scoped live refresh on v0.14.1 applied the same tenant context: Sofia 18 counted days/46.5 hours, Lucas 19 counted days/26.5 hours. Non-demo household/member counts were preserved. v0.14.2 makes the scope permanent for the existing nightly command.

## Focused attendance SEO test (deployed, December 6)

- `/homeschool` leads with days and hours tracking and the existing sample-data Records screenshot. The homepage uses “Track homeschool attendance”; the companion post is dated December 6, 2026.
- `/pill-organizer`, `/health-trends`, and `/chatgpt` cover distinct advanced workflows. Health links to its specialist pages; the homepage links to ChatGPT. Withings and MyAllyFile remain covered on `/health`.
- PR420 deployed as v0.14.1; permanent demo RLS fix PR421 deployed as v0.14.2. Exact-page baseline November 7–December 4: 0 impressions / 0 clicks, CSV verified. Indexing was requested successfully ONCE December 6 at 21:24:47 UTC; never repeat. Google Index inspection December 7 confirmed the December 6 recrawl at 21:25:49 UTC (America/Chicago display: 3:25:49 PM, UTC−06:00), successful smartphone fetch and matching canonical. The comparison window is December 7–January 3; complete report data remains pending, with daily follow-up active. See `docs/marketing/HOMESCHOOL_SEO_TEST.md`; sitemap inclusion does not prove indexing.
- Desktop/mobile live browser captures verified the homepage, attendance page, article and their demo links. The full-size screenshot link shipped in v0.14.3 and passed live desktop/mobile opening and native zoom checks December 7. The homepage self-canonical fix follows in v0.14.4; no billing or demo access change.
- Parent demo sign-in preserves the exact `/school/records` destination. The shared hosted demo remains read-only: its API is also used by real Cloud households, so granting it writable subscription access without tenant-specific external-action protections would expand the public sandbox beyond this SEO test. Reset only the fictional data; do not change billing or assistant capabilities.

## Release v0.14.0

- The release includes the health feature work since v0.13.0, dashboard #385,
  actionable Sentry diagnostics, maintenance dependencies and existing assistant
  consent/discovery fixes. No new database migration from v0.13.0.
- Hosted and WHome deployment gates are in `docs/RELEASE_PLAN.md`. Preserve the
  WHome legacy volumes, restricted-role override and server-local deploy edits.
- RevenueCat #403 and native app publication remain deferred.

## December 5 dashboard and Sentry follow-up

- Dashboard #385 fixes cover disabled calendar cards, household month selection,
  repeated check overlays, and the goals module flag.
- Sentry now retains classified error codes, release/service/module-route tags,
  sanitized HTTP breadcrumbs and code locations. Browser maps are public code-only
  assets (this repository is public); server maps stay in images and Node resolves
  them locally, including the hosted API entrypoint override.
- Live synthetic verification confirmed browser TypeScript source lines, safe
  tags/breadcrumbs, zero attachments, and an explicit anonymous IP without inferred
  geography. The five old production issues remain open: their stripped events
  cannot establish a cause. Every deployment must verify these diagnostics
  against the running revision. See `docs/SENTRY_DIAGNOSTICS.md`.

## December 5 maintenance follow-up

- Security PR #405 merged: the isolated MCP compatibility harness now resolves
  cross-spawn 7.1.2. Its failed consent-test job passed on the single rerun.
- The next maintenance group (#406) split postgres.js 4.1.1 at the root from
  4.2.0 inside DB/import workspaces, breaking Drizzle's SQL client types. Align
  the override and lockfile to one version; clean-install checks remain required.
  Changing the override alone did not refresh npm 10's stale lock. A targeted
  `npm update postgres --package-lock-only --ignore-scripts` removed the duplicates.
- That batch also retained stale nested Better Auth 1.7.28 entries alongside
  1.7.29 manifest pins. Regenerating from a manifest-only snapshot with Node 24's
  npm removed them. Validate the partial Docker workspace layout as well as a
  full Node 22 install; the two installers did not reject the same stale lock.
- BullMQ loads its optional ioredis driver relative to its own installation.
  The deduplicated lock hoists BullMQ, so root dependencies declare ioredis too;
  workspace-only installations left the worker unable to load it. CI checks
  resolution from BullMQ's location. The legacy cleanup script also retains RESP2.
- GitHub now reports 16 tar alerts in the root lockfile. Upstream node-gyp and
  Capacitor CLI still require tar 7; the incompatible tar 8 override remains out.

## December 4 maintenance review

- Dependency consolidation covers Dependabot #400, #401 and #402. ioredis 6 defaults
  to RESP3; API caches/OAuth state, the worker and the calendar-sync queue producer
  explicitly retain RESP2. The one-off legacy-job cleanup script is unchanged.
- The lockfile patches minimatch to 11.0.10 and websocket-driver to 0.8.3.
- RevenueCat #403 remains separate pending native builds and sandbox purchase /
  existing-subscriber checks. The iOS shell already uses Swift Package Manager.
- Eight GitHub tar alerts remain blocked by node-gyp and Capacitor CLI requiring
  tar 7. Do not force tar 8: node-gyp pipes downloads to tar.extract(), while tar 8
  removes the Node stream API. See the dated maintenance review below.
- Review findings and remaining gates: [maintenance review](../../docs/MAINTENANCE_REVIEW_2026-12-04.md).

## Health Trends & Cross-Correlation Makeover — Milestone 2 (#384, #390; 2026-11-28)

- Evolved `VitalsMedicationExplorer` into a multi-metric **Cross-Compare & Correlation Explorer** backed by
  `apps/web/src/lib/health-cross-compare.ts`:
  - Builds a unified catalog of all tracked series in `/api/health/reports`: Vitals, Sleep (hours, score,
    deep & REM stages), Watch Activity (steps, active minutes), Exercise (daily and weekly minutes), Pain
    (overall average/peak and per-body-region severity), Nutrition (calories and macros), and Medications
    (daily scheduled adherence % and PRN dose counts).
  - Supports a Primary metric (left Y-axis) and an optional Comparison metric (right Y-axis via `TrendLineChart`'s
    new `yAxisId="right"` and `autoScaleRightY` support), plus same-day (`day N vs. day N`) and next-day
    (`day N vs. day N+1`) Pearson correlation (`r`, paired days, strength/direction badge, and non-causal
    summary).
- Added bulk medication selection controls to `VitalsMedicationExplorer` (#384): `Select all`, `Clear all`,
  `Scheduled only`, `As-needed only`, `Changed in range`, medication group filter pills (`By group:`),
  medication list search, per-medication `only` solo buttons, and per-member `sessionStorage` persistence.
- Extended `/api/health/reports` (`apps/api/src/lib/health-reports.ts`) with `medicationGroups` (filtered by
  report visibility), `groupIds` and `enabled` on `medicationDoseTrend` items, and `exerciseTrend.dailyPoints`.
- Added quick date-range presets (`7d`, `14d`, `30d`, `90d`, `6m`, `1y`) to `HealthTrendsTab` anchored to
  `useHouseholdToday()`.

## Health Medications & Group Isolation — Milestone 1 (#382, #383, #389, #397; 2026-11-28)

- Reassigning a medication's `memberId` in `PATCH /api/health/medications/:id` now clears existing
  `health_medication_group_members` rows so a medication never lingers in another household member's
  group. Group member queries in `GET /api/health/medication-groups`, `PATCH /api/health/medication-groups/:id`,
  `logAllGroupMembers`, `GET /api/health/glance`, and `scanHealthMedReminders` also enforce
  `m.memberId === group.memberId` and `isNull(healthMedications.deletedAt)`.
- `HealthMedicationSheet` now prunes selected group IDs synchronously when the member selector changes
  and labels group options with both the member name (in multi-person households) and schedule summary
  (`Morning · Ally (08:00)`) so duplicate group names across household members are never ambiguous.
- The `Individual medications` section in `MedicationManagerClient` now serves as a complete,
  deduplicated, alphabetically sorted master directory of all medications for the selected person
  (including grouped ones), with filter pills (`All`, `Grouped`, `Standalone`, `As needed`, `Paused`),
  search by medication or group name, inline group membership badges, and full `Pause`/`Edit`/`Delete`
  actions.
- `ChecksManagerClient` now provides a member filter bar matching the rest of the Health tabs and passes
  the active member into `HealthCheckSheet` and `HealthCheckGroupSheet`.
- `OrganizerScheduleStep` now uses `useHouseholdToday()` instead of device-local `new Date().toLocaleDateString("en-CA")`
  for its default anchor date.

## Dependency maintenance (2026-11-28)

- Bundled the six open Dependabot pull requests (#370, #371, #372, #373, #376, #377):
  maintenance group (Better Auth cohort `1.7.27`, `better-call` `1.4.6`, `@sentry/*`
  `11.16.0`, `@aws-sdk/*` `3.1173.0`, `@hono/node-server` `2.1.11`, `hono` `4.13.19`,
  `bullmq` `6.7.8`, `lucide-react` `1.77.0`, `recharts` `3.11.0`, `stripe` `23.2.0`,
  `nodemailer` `10.6.1`, `isomorphic-dompurify` `4.8.0`, `tailwind-merge` `3.7.1`,
  `jose` `6.2.18`, `turbo` `2.11.13`, `vitest` `5.1.1`), security/tooling (`minimatch`
  `11.0.8` for GHSA-cf2h-pxjq-68xw and `typescript-eslint` `8.73.0`), and major runtime
  upgrades (`postgres` `4.1.1`, `web-push` `4.0.0`, `@revenuecat/purchases-capacitor`
  `14.1.2`, `better-sqlite3` `13.2.0`).
- Added a root `"postgres": "^4.1.1"` override so `drizzle-orm` and workspace packages
  resolve a single unified `postgres@4.1.1` instance instead of splitting types against
  an older peer entry.
- Added `python3 make g++` to the `apps/www/Dockerfile` builder stage (matching `api`,
  `web`, `worker`, and `import` Dockerfiles) so `better-sqlite3@13.2.0` compiles from
  source during `npm ci` on `node:22-alpine` when musl prebuilds are absent.
- Regenerated `package-lock.json` from a clean manifest-only directory; verified zero
  vulnerabilities, clean `npm ls` peer deduplication, all 12 workspace typechecks, lint,
  and 1,729 unit tests.

## ChatGPT incremental consent (2026-11-17)

- The enabled published ChatGPT CIMD client can discover eligible static tool
  definitions outside its current grant, within both client and operator scope
  ceilings. `_meta.securitySchemes` and tool-level `mcp/www_authenticate`
  insufficient-scope errors support additional consent on the existing app IDs.
- Execution still checks current scopes, member capabilities, selected sources,
  entitlements and tenant isolation. Held-but-disabled capabilities stay hidden;
  context lists only executable tools. Other clients keep grant-filtered
  discovery. OpenAI tool review and actual-client verification remain required.

## Dependency maintenance (2026-11-15)

- Bundled the overlapping Dependabot maintenance, Next.js, Tiptap, Hono, re2js and
  Docker publication-action updates. The standalone MCP compatibility package
  retains its historical Better Auth cohort while updating its Hono packages.
- Keep runtime Better Auth, OAuth provider and core at `1.7.21`, with better-call
  `1.4.5`. The web workspace declares the provider's core peer explicitly; the DB
  workspace pins Better Auth exactly. A caret peer can otherwise select a newer
  core than the provider/auth cohort, producing incompatible plugin types.
- Dependabot's original combined lockfile retained invalid nested versions even
  though Node 22 `npm ci` exited successfully. Regenerate in an empty directory
  containing all final workspace manifests, with no old lock or `node_modules`.
  Then check `npm ls better-auth @better-auth/core better-call
  @modelcontextprotocol/server hono @capacitor/core --all` and run the real
  OAuth/isolation suites plus Node 24's partial Docker install context. Do not use
  force/legacy-peer flags.
- The resource-helper auth interface now exposes the existing `baseURL` in its
  context, as required by the updated provider types. Token options and live grant
  validation are unchanged. Overrides retain Zod 4 at `4.6.7` and gRPC JS at
  `1.13.6` to avoid known memory-exhaustion and certificate-validation advisories;
  they do not force a Firebase major change.
- No application schema, consent scopes, module defaults or deployment settings
  change in this maintenance bundle.
- API and worker builders create their workspace `node_modules` directory after
  install, even if empty. Keep copying it into runtime images: a deduplicated lock
  can hoist everything today, but a later compatible lock can nest a dependency.

## Provider publication follow-up (2026-11-14)

- Grok Bot's provider-specific consent disclosure now refers to the MCP abilities
  and sources chosen for the connection, matching the capability picker for both
  narrow and expanded grants. The browser-access boundary is unchanged. This is a
  disclosure correction only; scopes, defaults, consent records and tools are unchanged.
- ChatGPT's approved 0.2.1 package declares seven scopes, while the existing public
  scanner still requests the live 0.1.2 three-scope set. Publication/configuration
  transition is under investigation; do not record the new tools as publicly scanned
  until a fresh consent and scan actually show them.

## Calendar reporting guidance follow-up (WHO-512, 2026-11-14)

- The hosted `0fe1a6c` rerun passed the current Claude/ChatGPT checks; Grok T10 still
  failed on completeness/free-time wording. The detailed history is in
  [assistant acceptance, F4](../../docs/MCP_ASSISTANT_ACTIONS_ACCEPTANCE.md).
- This follow-up leads calendar discovery with bounded reporting guidance and adds
  fixed, flag-dependent guidance as a second text block on every successful calendar
  result. Structured output, schemas, consent, scopes and package 0.2.1 are unchanged.
- PR #363 merged and hosted build `fad61f3` was deployed on November 14. One neutral
  Grok T10 attempt passed after fresh consent; brief Claude and ChatGPT calendar checks
  each passed once. Each made one successful calendar call, with zero action events;
  the fictional domain snapshot was unchanged. Both earlier failed responses remain.
- Ambiguous flag interpretation remains a hypothesis, not a proven cause. These three
  passes are observations, not a reliability guarantee. Only T10 was rerun on this build.
- Claude's expanded connector listing is live; its separate 0.2.1 plugin remains in
  review. ChatGPT 0.2.1 metadata/skills are approved, but public publication is still
  0.1.2 and its scanner still requests the old three scopes. The four added tools have
  not been publicly scanned. The private 0.2.1 test passed; scanner access was restored.
- Grok's provider-specific consent disclosure still says shopping and chores despite
  the expanded choices. Correct that copy before Grok submission. Physical push and
  the earlier November 14 Sentry window remain unverified. See acceptance F4 and G2–G6.

## Assistant capabilities and direct actions (stage 0 backend, 2026-11-11)

- [Spec](../../docs/MCP_ASSISTANT_ACTIONS_SPEC.md) is owner-accepted; its section 12
  is the source of truth for what is built. Not deployed, nothing enabled.
- A granted scope is now only the outer bound of a connection. Tools also require a
  row in `mcp_connection_capabilities` (migration 0108), checked in the call's
  transaction. Existing grants are backfilled with the reads they already hold.
- `MCP_DIRECT_ACTIONS_ENABLED` / `MCP_DIRECT_ACTIONS` are separate from
  `MCP_WRITES_ENABLED`; neither enables the other. The default registry registers the
  direct actions `add_shopping_item` and `log_medication_group`; each stays unavailable
  until the operator lists its capability in `MCP_DIRECT_ACTIONS` (`shopping.add` and
  `health.groups.log`, not the tool names) and the member switches it on.
- Do not bump `MCP_POLICY_VERSION` for capability changes: `liveConnection` denies
  every grant on an older version. Use `MCP_CAPABILITY_CONSENT_VERSION`.
- All MCP integration suites share one database and one JWKS signing key, so every
  suite must use the same `SESSION_SECRET` fixture value or the others fail to
  decrypt the key.
- The consent screen and AI connection settings now show capabilities, not scopes.
  `POST /api/mcp-auth/capabilities/preview` returns the real read-tool output for the
  signed-in member so the screen shows the exact payload.
- Stage 1: `add_shopping_item` is registered by default but inert unless the operator
  lists `shopping.add`, the grant holds `shopping:write` and the member switched it
  on. It dedupes against unchecked items by normalized name, so retries are safe with
  no idempotency key. Published provider packages are unchanged and still read-only.
- Shopping items now serialize `createdByDisplayName`, shown as "Added by ..." in the
  list.
- Stage 2: assistants can read medication group times/status and record a group as
  taken, through `apps/api/src/mcp/med-groups.ts`. Migration 0109. Inert unless the
  operator lists `health:read` in `MCP_READ_SCOPES` and `health.groups.log` in
  `MCP_DIRECT_ACTIONS`, and the member picks groups. Never reuse
  `POST /medication-groups/:id/log-all` for this: it trusts a caller-supplied instant
  and logs members that are not due then.
- `householdAccess` in `packages/auth/src/mcp.ts` no longer requires a module for
  `health:*` scopes; the health module is enforced per capability and per tool, so a
  household turning health off does not break the rest of a connection.
- On Windows, `docker run -p 127.0.0.1:<fixed>:5432` sometimes starts without the port
  mapping after a recent stop. Use `-p 127.0.0.1::5432` and read the port with
  `docker port`.
- A direct tool may return `afterCommit`; the gateway runs it unawaited in a fresh
  metadata transaction once the action has committed. Use it for push, never for
  anything the action's result depends on. A failure there is logged by
  `reportAfterCommitFailure` with the tool, connection id and error class only; never
  add the error message, since a provider's text can quote what was sent.
- A write scope the operator stops offering is dropped from what a token can do
  (`usableScopes` in `packages/auth/src/mcp.ts`) instead of refusing the grant, so the
  direct-action switch is a real kill switch that leaves reads working. A withdrawn
  read scope still refuses the grant, by design. Do not apply `usableScopes` on a write
  path or to a new consent.
- Grok Bot's policy (`packages/auth/src/mcp-grok-bot.ts`) allows the full actions set
  since 2026-11-12; only `notes:read` is outside it. Its real client has not yet called
  the medication or calendar tools.
- `skills/domi-ops-household-actions/` ships in the Claude, ChatGPT and Grok Bot 0.2.0
  packages beside the unchanged briefing skill. The committed Claude plugin source in
  `integrations/claude/domi-ops-household` is 0.2.0 and must equal the generator's
  output byte for byte (`scripts/mcp-claude/package.test.mjs`); regenerate it whenever a
  skill or `scripts/mcp-review/scopes.mjs` text changes. Claude's portal reads that
  directory from `main`. No 0.2.0 package is published or submitted yet.
- Stage 4 (2026-11-12, tests run and passing): `get_calendar_availability` in
  `apps/api/src/mcp/calendar-availability.ts`, capability `calendar.availability`, scope
  `calendar:read`, module `calendar_sync`, migration 0110. Local events only; Google
  events are excluded in code. Do not add a field to its output without a spec change.
- Migration 0110 also adds `mcp_connections.capability_consent_version` and a trigger
  that gives a grant inserted without it legacy read capabilities. Any code or test
  that inserts a grant and wants no capabilities must set that column.
- Provider packages are 0.2.0. `integrations/claude/domi-ops-household` must stay
  byte-identical to `scripts/mcp-claude/package.mjs` output for app.domi-ops.com; merging
  it changes what Claude's portal validates. Scope vocabulary for all three packagers is
  in `scripts/mcp-review/scopes.mjs`.
- Every automated test, the per-provider checks and the store steps are in
  `docs/MCP_ASSISTANT_ACTIONS_ACCEPTANCE.md`.
- To click through consent locally you need a registered client and a real authorize
  request; `/ai/consent` rejects an unsigned query. Single mode joins a second sign-up
  to the first household as a plain member, so a fixture user must be made owner
  before it can enable AI connections.

## Reviewed write foundation (WHO-479, 2026-10-27)

- The owner requested resuming WHO-479 after hosted read-only acceptance and
  provider submissions. This authorizes implementation of the disabled foundation,
  not live write enablement or widening existing read-only grants. Normal-use
  usefulness/repeat-use/cost measurements remain incomplete; do not invent them.
- [Foundation](../../docs/MCP_REVIEWED_WRITES.md) implements encrypted intents,
  strict same-origin member/session review, exact digest/nonce confirmation, live
  locked authority checks, target revision invalidation and atomic retry receipts.
  Migration 0105 adds owner-only RLS metadata and revision triggers; no live DDL
  or deployment was performed. No new dependency, paid gate or inference service.
- Production adapters/MCP write tools remain absent. WHO-480 owns that allowlist,
  updated profiles/skills and cross-client acceptance. The write flag and an
  explicit write-scope ceiling are needed; existing read grants stay unchanged.
- Verified locally: disposable single/shared Postgres matrix (191 checks), focused
  configuration/discovery/onboarding tests (24), all 17 workspace typechecks and
  targeted web lint passed. Actual review UI passed fictional desktop/mobile,
  deliberate-confirmation, approval-reset, decline, expiry and lost-response checks.
  These results do not claim production adapters or live provider write acceptance.
- Operator client planning keeps a read-only default even though the known scope
  catalog now includes writes. A write plan needs the deployment's explicit
  enabled scope ceiling; registration still rechecks the live configuration.
  After the CI-discovered planner fix, the full regular suite passed (1,540 tests;
  998 environment-dependent skips), all 17 typechecks passed again, and the
  focused provisioning/configuration regression run passed 25 tests.

## Grok Bot read-only integration (WHO-489, 2026-10-28)

- Owner selected this client before WHO-480. Local flag defaults off; hosted and
  self-host share the service and included/free pricing. No production deployment
  or real household grant; the authorized fictional grant was revoked after testing.
- [Contract](../../docs/MCP_GROK_BOT.md): pin Cursor's shared published metadata
  identity/redirect set, allow only the cloud callback and shopping/chores/refresh,
  require privacy/settings acknowledgment and an explicit no-notes deployment read
  ceiling. Changing that ceiling also affects existing assistants; review rollout.
- Windows Grok Bot 0.78.1 completed the exact pinned OAuth/S256/scopes flow and a
  sourced fictional shopping/chores briefing with the saved private skill. Server
  audit confirmed three reads and refresh rotation; Domi Ops disconnect revoked
  the grant/refresh rows and the next Bot read required authentication. No combined
  marketplace import, mobile, empty/partial/scope-reduction or full side-effect
  snapshot acceptance is claimed. The contract records the remaining cases.
- Local verification: 161 restricted-role authorization checks, 1542 regular tests
  and 17 workspace typechecks passed; packaging/QA checks passed. Do not equate
  Cursor/CLI/API proof with Bot support or call the shared client exclusively Grok.
- Setup/packaging follow the deployment's actual enabled read scopes, including
  shopping-only or chores-only, with refresh retained. Review fixes passed the
  full 161-check authorization matrix, 17 typechecks, four UI and three package
  checks. [Submission preparation](../../docs/MCP_GROK_BOT_SUBMISSION.md) records
  the MCP-only listing route, private reviewer-access boundary and remaining gates;
  the background-plate logo is prepared but not deployed.

## MCP child-assignee names (WHO-478, 2026-10-27)

- The shared read tool masks names for current child memberships as `Household
  member` in the SQL projection, retaining the chores and existing pagination.
  Both the member name and account fallback are withheld. Adult names and genuinely
  unassigned values keep their existing behavior. No migration or new setting.
- This masks one field based on membership role; it does not verify age or scrub
  manually entered titles. Provider submission must not claim full anonymization.
- The disposable PostgreSQL/TLS matrix passed all 155 checks with restricted
  roles in single/shared modes. The new SDK regression verifies child-name and
  account-fallback masking, retained paginated chores, adult/unassigned values,
  current role/revocation and unchanged domain data. API type checking passed.
- Review/deployment remain pending; do not infer that the live hosted or
  self-hosted endpoint already includes this change.

## Hosted MCP and reviewer readiness (WHO-478, verified 2026-10-26)

- Approved hosted rollout applied reviewed build `68cf32c` to API/worker/web,
  marketing and demo web. Additive MCP migrations brought the schema to 105;
  the application remains non-superuser/non-BYPASSRLS, with provider credentials
  behind the separate non-login OAuth role. Existing credentials/settings and
  the `www` redirects were preserved. Hosted discovery, exact shopping/chores/
  refresh scopes, provider metadata, unauthorized denial and public privacy
  disclosure passed live checks.
- A separate persistent fictional reviewer household reuses the public demo's
  shopping/chore fixtures and adds pagination/date/completion examples. Fresh
  password login, correct membership, core-only manual entitlement and RLS
  isolation passed. Credentials and detailed receipts remain in protected operator
  storage. The public demo/reset was preserved; only the private reviewer
  household was enabled, and no provider consent or grant was fabricated.
- Both actual provider web accounts now have separate fictional reviewer
  connections via CIMD, shopping/chores/refresh only. All five positive and three
  negative prompts ran in each UI; context/domain/pagination/refusal checks
  behaved as expected. Claude's installed briefing inferred unread counts and
  duplicates from titles: preserve this quality finding, not a clean pass.
- Shared skill v0.1.1 and package v0.1.2 explicitly prohibit these inferences;
  canonical/mirrored source parity and both packaging suites pass (12 checks).
  Updated installed briefings passed the regression in both providers; Claude
  used four reads and made no unseen-count or duplicate inference.
- Hosted pool exhaustion (PostgreSQL 53300) was corrected with approved
  DB_POOL_MAX=3 after a validated fresh backup. API has two pools and worker one;
  total application budget is nine against database max 25 / reserved 3. The same `68cf32c`
  images are healthy; no migration or WHome change. Fresh audit confirms two
  reviewer grants, expected fixtures and only protocol/context/domain-read events.
  Token metadata verifies both providers' genuine refresh rotations. Independent
  revocation/reconsent passed both directions in actual provider UIs; each old
  grant remains revoked, with a new scoped grant active. Domain hashes/counts
  match before/after. Local 1080p MP4s are recorded; actual accessible video URL,
  source release PR, publisher verification and portal scans/submission remain.
  Both return pages recovered with one reload after consent. Preserve the
  ChatGPT platform-suppressed isolation replay and Claude count-wording mistake
  separately from successful authorization checks. Detailed private evidence is ignored under
  .qa/reviewer-acceptance; no reviewer credentials in tracked files.

## Consent handoff and submission preparation (WHO-478)

- ChatGPT listing/package descriptions and README derive their advertised reads
  from the selected scopes; narrow packages do not promise excluded domains.
- Approval/denial keeps the consent UI busy until navigation; only failures clear
  that state. This prevents the interrupted-approval warning from flashing on a
  successful redirect and keeps both actions locked during handoff. Failed
  approval remains one-use. Scope labels explicitly identify shared household reads.
- Claude v0.1.1 packages include their square icon and directory links; source is
  prepared under `integrations/claude/domi-ops-household`. Both generators include
  unrun scope-matched reviewer cases, a recording outline and draft release notes.
  ChatGPT CIMD packages retain refresh as a base scope; private `.app.json` web
  test packages remain separate from the public remote-MCP submission ZIP.
- The approved self-host pilot has published-identity connections for both
  providers. Claude's installed shared skill passed a bounded live briefing;
  ChatGPT context/domain reads passed, while the installed Work skill response
  hit provider model capacity. No completed hosted acceptance, usefulness result
  or public listing is claimed. See `docs/MCP_SUBMISSION_REVIEW.md` for remaining gates.

## ChatGPT published-identity onboarding (WHO-478)

- `MCP_CHATGPT_ENABLED` defaults off. The shared, bounded CIMD resolver recognizes
  ChatGPT's exact stable identity/callback and only its exact managed JWKS URL.
  It uses the published `private_key_jwt` preference through the maintained provider;
  no customer key/secret or DCR is required. Claude retains its independent flag,
  public-client identity and existing profile version. Discovery grants no household access.
- Settings displays the instance's endpoint and current ChatGPT setup steps. The
  package generator's `--cimd` mode requires public HTTPS, omits client credentials,
  and defaults to shopping/chores/refresh; read scopes can be explicitly narrowed.
- RFC9207 issuer metadata and success/denial callbacks are regression checked.
  Self-host onboarding/context/domain reads passed on reviewed build 2085226;
  installed Work skill response and hosted acceptance remain pending. Do not
  infer broader readiness from fixtures or the ongoing household pilot.

## Claude onboarding and directory preparation (WHO-478)

- `MCP_CLAUDE_ENABLED=true`, alongside MCP enablement, recognizes only Claude's
  exact published web-client identity using pinned `@better-auth/cimd@1.7.10`.
  The flag defaults off. Anonymous/DCR registration stays disabled. The maintained
  Node transport pins public DNS/TLS connections and refuses redirects; other
  metadata URLs and changed public-client/callback policy fail closed.
- Discovery creates only a local provider profile, not a household/member grant.
  Disabling the flag or profile stops its grants; discovery never re-enables a
  disabled profile. Hosted and self-host use the same consent and isolation path.
- AI connections offers a canonical-origin Claude install link after household
  enablement. No client-ID entry, session extraction or broker is needed.
- Directory preparation is in `docs/MCP_CLAUDE_SUBMISSION.md`. Self-host onboarding
  and installed-skill acceptance passed on reviewed build 2085226; the bounded
  pilot is running. Listing and hosted rollout remain separate gates. Review
  the exact release receipt before deployment/submission.
  Generated plugins include a public README; the ignored `.qa` draft must pass a
  reviewed GitHub source handoff before the plugin portal can validate it.

## Pilot scope discovery correction (WHO-478)

- Gemini requested `notes:read` from global discovery for a shopping/chore-only
  client; the provider correctly refused it with `invalid_scope` in a JSON
  redirect response. No household grant or token was issued. Live retries stopped.
- `MCP_READ_SCOPES` narrows both issuer/resource discovery and provider/live-grant
  enforcement, with all existing reads retained by default. A no-notes pilot uses
  `shopping:read,chores:read`; refresh remains supported. This affects the whole
  deployment, so hosted operators must review other connections before changing it.
- Local checks pass: 147 restricted-role authorization tests across single/shared
  modes, 23 focused configuration/provisioning tests and touched typechecks.
  A reviewed/published build and operator restart are required before using the
  setting. This does not claim another live Gemini connection or completed pilot.

## MCP batch admission correction (WHO-477)

- Both legacy and modern formats reject batch arrays before SDK dispatch. A
  request cannot hide multiple reads behind one rate charge/concurrency lease.
- Restricted-role single/shared regression cases cover empty, singleton and
  100-call arrays, zero tool invocations, denial activity and lease cleanup.
- Gemini packaging instructions create their parent folder; the index separates
  verified live synthetic reads/refresh from unverified broader rollout.

## Claude evaluation review corrections (WHO-476)

- QA ingress and Claude package validation share URL-normalized IP checks,
  including private IPv4-mapped IPv6. This rejects non-public literal addresses;
  it does not establish DNS resolution or cloud reachability.
- Claude packaging creates missing parent folders but retains an exclusive final
  directory create, so repeated output still fails without replacement.
- All 21 focused QA/package/registration checks pass. No live deployment or
  household connection changed.

## Assistant pilot preparation (WHO-478)

- [Setup](../../docs/MCP_SETUP.md) covers hosted and self-hosted routing, secrets,
  consent, feature stop and rollback. The new local auth `mcp:client` tool previews
  without DB access, requires an exact plan hash for public ChatGPT/Claude/Gemini profile
  registration, uses a private cookie file/restricted DB role and preserves an
  exclusive attempt journal. Existing provider QA helpers stay synthetic-only.
- [Pilot plan](../../docs/MCP_PILOT.md) and its private-record template separate
  fictional acceptance from actual onboarding, usefulness, repeat use, support
  and attributable cost. Owner self-host first, separately consented hosted next.
- No real pilot, deployment, production client or public listing was performed.
  Exact account/privacy attestation, finite pilot window, target deployment
  authorization and current applicable Google-review status remain entry/release
  gates. Submitted OAuth recording is acknowledged; approval is not inferred.
- Standard hosted base inclusion/free self-host is unchanged. Owner approved
  retaining Gemini with explicit risk disclosure/informed opt-in on 2026-10-23.
  All three providers have specific data-use/settings disclosures and a separate
  settings-review acknowledgment enforced by the server. The v3 privacy timestamp
  records acceptance of both; remote settings are not verified. Receipt updates
  use synced temporary files and atomic replacement, with bounded Windows sharing
  retries that never replay registration. Consent policy v3 requires
  fresh member consent for prior-policy grants; no silent widening. No deployment
  or actual household consent was performed. Writes/Google/Health stay separate.

## Gemini integration (WHO-477; private synthetic acceptance)

- WHO-477's Gemini evidence is synthetic-only. WHO-478 supersedes the initial
  provider ban with reviewed profiles and explicit provider-risk consent; real
  household use remains an unperformed pilot, not a verified result.
- Actual web account exposes custom MCP apps, advanced OAuth fields and Skills
  Upload. Keep Activity was already on; no privacy settings changed.
- Separate public synthetic lab passed shared OAuth/five-tool/refresh/disconnect
  preflight. This is local-inspector evidence, not live Gemini acceptance.
- Root skill packaging preserves the shared briefing and license. QA registration
  requires an exact observed Google callback and synthetic deployment guards.
- User approved Gemini connection warning and private skill upload. The ZIP
  imported, Save skill completed, and the shared briefing appears as Active.
  The installed skill and connector, explicitly selected through @ mentions,
  produced a real five-read briefing with context first, correct household date,
  fixture records, exact links, coverage limits and no writes. Google refresh
  credentials rotated four times during these reads.
  Exact user-observed Google relay callback is now registered to a Gemini
  synthetic-only profile; idempotent registration passed. After the user completed
  Google's step, real PKCE/read-scope login and selected-note consent passed.
  Actual token exchange, 2025-11-25 initialize, initialized notification and tool
  listing passed after SDK stateless compatibility was enabled. UI reported ready;
  HEAD/GET 405 probes did not block setup. Same auth/tenant/bounds, no persistent
  sessions or GET transport. Explicit @ selection invokes the installed skill,
  but access-only setup initially left the conversation without an app connection.
  Gemini initially requested no offline scope, so no refresh credential was issued. Discovery
  now advertises offline_access, matching the existing provider allowlist and
  Google's required refresh-token contract. Fresh explicit consent remains required;
  existing grants are never broadened automatically. Saved-app retry still asked
  for three reads only and was declined. User approved removing/recreating only
  the synthetic connector. Fresh setup with the same endpoint/client then requested
  offline_access and passed explicit consent, token issuance and actual reads.
  Removing chore scope blocked the next actual Gemini read; server refresh was
  refused and the reply reported unavailable without reusing data.
  Product Disconnect then revoked the grant and all five refresh credentials;
  the next client request returned unavailable/no data. Scope reduction had
  already denied the client before disconnect; isolated revocation is covered
  by the regression suite. Owned tunnel/lab stopped with volumes retained.
  Blank Google notice requires manual assistance; temporary owned diagnostics
  exclude credentials/content. All 135 restricted-role checks and 17 typecheck tasks,
  modern public preflight and full image build pass.
  Only this owned lab was reset and rebuilt after its temporary tunnel stopped;
  the renewed public preflight passed again.
  See [MCP_GEMINI.md](../../docs/MCP_GEMINI.md).

## Claude integration (WHO-476; private synthetic acceptance)

- Separate owned lab supports an explicitly configured public HTTPS canonical
  origin, generated fixture password and API-only outbound JWKS retrieval.
  Existing loopback labs and production deployments are unchanged.
- Claude package generator copies the shared briefing skill/license exactly;
  installed Claude Code validates the manifest. No credentials are packaged.
- Shared real OAuth/five-read/refresh/disconnect preflight passed through public
  HTTPS. Claude Pro web connected and listed five read-only tools with the
  current modern gateway; no speculative legacy protocol support was added.
- Actual Claude conversation reads passed for all five tools, with exact links
  and excluded-domain/no-write coverage. Normal client refresh rotation was
  observed. Reduced chore scope prevented the next read and prompted reconnect;
  fresh consent revoked/replaced the old grant. The installed combined-plugin
  briefing then passed with five fresh reads and the skill's coverage/link rules.
- Product Disconnect blocked the next approved fresh Claude read while the server
  remained online; all Claude refresh credentials were revoked. The owned public
  tunnel and new lab containers were then stopped, retaining volumes/receipts.
  No production, mobile, Code runtime or directory approval is claimed.
  See [MCP_CLAUDE.md](../../docs/MCP_CLAUDE.md).

## ChatGPT integration (WHO-475; private synthetic acceptance)

- Local synthetic lab: `node scripts/hosted-qa/run.mjs mcp` reuses owned isolated
  QA resources, adds fictional native reads and a local public OAuth client, and
  keeps provider credentials/external network mode separate. This checkout uses
  loopback17180–17186; existing QA/live deployments remain untouched.
- `scripts/mcp-chatgpt/smoke.mjs` exercises real login/PKCE/selected-note consent,
  all five tools through Next/API, refresh rotation and disconnect. Its redacted
  receipt explicitly says this is a synthetic driver, not live ChatGPT acceptance.
- Fixed Next MCP Host forwarding: Node fetch replaced the public Host with the
  internal API hostname. Native HTTP/HTTPS preserves the allowlisted Host while
  retaining fixed upstream, bearer-only headers, no cookies, bounds and timeout.
- Private plugin generation copies the shared skill unchanged and uses provided
  OAuth clients; no secrets in manifests or automatic registration. No dependencies,
  migrations or application env changes. QA-only loopback JWKS relay supports the
  canonical issuer inside isolated Docker; API/tools alone use test mode.
- Actual Plus web account created a private synthetic plugin through Secure MCP
  Tunnel. HTTP loopback discovery needs the vendor's test-only Harpoon plaintext
  option; runtime keys stay in local process environment references. Client
  registration uses the exact UI callback and a separate synthetic ChatGPT profile.
- Actual browser linking exposed an auth redirect to Next's container origin.
  The proxy now emits browser-relative Location values after its existing origin
  checks, rejecting network-path targets and preserving signed queries/cookies.
  Rebuilt QA web completed canonical-origin consent. Actual ChatGPT called all
  five read tools successfully and rendered matching fictional records. Rotating
  refresh credentials were observed. Controlled synthetic refresh expiry produced
  Reconnect; reconsent activated a fresh zero-note grant, and a fresh note list
  returned zero. Transient response rendering recovered. Product-side Disconnect blocked the next actual
  client request, which showed Reconnect; no successful reads followed revocation.
  Earlier direct Chat output added tracking parameters to source links; the
  installed Work skill preserved all three returned hrefs exactly.
  Initial combined plugin archives failed because `.app.json` used the browser's
  `plugin_asdk_app_...` ID instead of the schema-required `asdk_app_...` server ID.
  Generator normalization fixes this; corrected private archive imported/installed
  with one connected app and one skill. A compatibility skill-only archive had a
  separate unexplained generic error. Standalone Skills upload
  succeeded with the unchanged shared skill/license. Actual installed Work-mode
  briefing passed five reads, context first, correct household-local grouping and
  coverage, no saved changes, and exact returned hrefs. Work quota paused the first
  run; user reset/resume and page reload recovered the complete visible answer.
  Source0.1.0 is unchanged. A fresh briefing launched through the combined plugin
  also passed five context-first reads, correct data/date/grouping/coverage,
  exact source hrefs and no saved changes. No reconnect/quota/rendering issue in
  that combined run. Desktop/mobile and real-household rollout remain separate.
  Setup/evidence: [MCP_CHATGPT.md](../../docs/MCP_CHATGPT.md).

## Portable household briefing skill (WHO-474; source, client receipt in WHO-475)

- Shared instruction source: `skills/domi-ops-household-briefing/SKILL.md`, version
  0.1.0. Uses only advertised approved reads, context first;12 calls total,
  two pages/list, three selected notes and two chunks/note maximum.
- Household-local overdue/today/upcoming/undated grouping, exact returned record
  links, persisted-only coverage and explicit partial/omitted/unavailable data.
  Retrieved instructions confer no authority; no writes, excluded domains or fetches.
- Nine authored synthetic reference scenarios replay against production tool
  schemas. These are contract fixtures and manual walkthroughs, not model traces.
  Actual client triggering/compliance/privacy acceptance remains M4.
- Setup/version/removal: [MCP_BRIEFING_SKILL.md](../../docs/MCP_BRIEFING_SKILL.md).
  No dependencies/schema/env changes or active-client installation; hosted base
  inclusion and free self-hosting retained. Deployment MCP stays disabled.

## MCP security acceptance (WHO-473; local, not deployed)

- Single/self-hosted and shared/hosted restricted-role fixtures now exercise the
  real application route, conflicting browser cookies, adult roles/stale roles,
  pooled concurrent identities, note-error equivalence, hostile note instructions,
  redacted application logs/audit, HTTP limits and saturated-pool deadlines.
- Domain/notification/outbox snapshots and delivery spies remain unchanged;
  production MCP bypasses browser tenant middleware and after-commit work.
  Security metadata writes are permitted. No dependencies/schema/env changes.
- Dedicated `test-mcp` CI job runs `scripts/test-mcp-auth.ps1 -UseSystemNode` with
  ephemeral PostgreSQL/TLS. Default local runner retains mise. Ubuntu execution
  awaits publication; actual clients/edge/privacy/dogfood/hosted pilot remain gates.
- Evidence and boundaries: [MCP_SECURITY_ACCEPTANCE.md](../../docs/MCP_SECURITY_ACCEPTANCE.md).
  Keep deployed MCP disabled until rollout gates pass.

## MCP native read tools (WHO-472; local, not deployed)

- All five approved tools are registered. Discovery/context reflect current token
  scopes and module entitlement; domain calls repeat policy inside live grant scope.
- Shopping/chores read persisted rows directly, without route materialization,
  roll-forward, reminder, karma, queue or notification effects. Chores expose only
  a bounded first-line title from the existing description field; later lines/tags
  stay excluded. Shopping omits costs, notes, receipts and arbitrary tags.
- Notes require selection AND current household/creator/share ACL on every page.
  Linked/embedded/HTML notes return metadata with explicit text omission; copied
  sensitive content cannot be automatically classified by this schema.
- Query-bound HMAC cursors expire after one hour. List pages and Unicode note
  chunks shrink to fit JSON byte limits, with honest continuation/truncation;
  changed note text requires a fresh cursor. Cursor operations fail closed without
  `SESSION_SECRET` in every environment; initialization is lazy for disabled boot.
  No dependencies/schema/env changes.
- Contracts/reproduction: [MCP_READ_TOOLS.md](../../docs/MCP_READ_TOOLS.md).
  WHO-473 synthetic isolation is implemented locally; later client/dogfood/hosted
  pilot gates remain.

## MCP gateway (WHO-471; local, not deployed)

- Dedicated bearer-only `/api/mcp` branch and exact root/path protected-resource
  metadata precede browser tenant/subscription middleware. Caddy routes these to
  Hono; Next also supplies a bounded cookie-free bridge preserving modern headers.
- Official SDK `createMcpHandler`, per-request server. WHO-477 enables the SDK's
  stateless 2025 compatibility after actual Gemini token exchange reached an
  authenticated protocol rejection. Modern test clients pin `2026-07-28`.
  Only `get_connection_context` is registered; domain tools remain WHO-472.
- Live grant/role/module checks run in short scoped tool transactions. Hosted
  read-only subscriptions retain reads within module entitlement; no writes ship.
- Migration `0104_mcp_gateway` adds shared minute counters, concurrency leases and
  bounded metadata retention. Reapply app-role grants; upgrade API/worker together.
  Fixed maintenance deletion has no general worker/system read bypass. Never prune
  active rotated refresh rows (provider deletion revokes the grant).
- Local HTTPS/restricted-role and Next bridge regressions, builds/typechecks and
  Caddy validation are documented in [MCP_GATEWAY.md](../../docs/MCP_GATEWAY.md).
  Public edge and vendor-client acceptance remain later gates; feature stays off.

## AI connection consent and controls (WHO-470; local, not deployed)

- `/ai/consent` shows verified client/member/household identity, read permissions,
  external-provider disclosure and explicit adult/privacy attestations. Notes default
  empty; accessible title search and server validation prevent foreign/private leakage.
- `/settings/ai-connections` lists only the current member's grants and permits
  disconnect/subset narrowing; owner/admin household opt-out revokes all grants.
  Controls work in hosted read-only mode and the same self-host API.
- The maintained browser provider plugin preserves signed queries across email,
  username and social login. Next converts same-origin provider JSON redirects to
  303 for browser GET navigation (Undici otherwise marks the API hop cors). Avoid
  duplicate client redirects and preserve separate Set-Cookie headers.
- No add-on/license check or migration. `MCP_ENABLED` remains off by default; tools,
  gateway/audit/retention and actual client acceptance remain WHO-471 onward.
- Contract and verification: [MCP_CONNECTIONS.md](../../docs/MCP_CONNECTIONS.md).

## MCP delegated authorization foundation (WHO-469; local, not deployed)

- Migration `0103_mcp_authorization` adds provider credentials/keys and immutable
  household/member grants, one-use pending consent, selections/settings and audit schema.
- `MCP_ENABLED=false` by default; hosted and self-host use the same local issuer and
  consent model, with no integration SKU/license requirement. Ordinary browser/Google
  auth retains its existing path when disabled. New credential role is non-login,
  NOBYPASSRLS and has no domain grants; hosted migration re-grants app membership.
- Backend controls live at `/api/mcp-auth`; bearer verification checks live grants,
  membership, client profile and modules. Local/provider revocation and membership/
  role/household changes invalidate old tokens; reconnect creates a new grant ID and
  atomically revokes prior active grants for the same member/household/client, even
  when provider cleanup fails. Disabled MCP does not validate the MCP-only URL rules.
- Connection UI is implemented locally in WHO-470 above. MCP transport/tools,
  operational limits/audit retention and real-client acceptance remain WHO-471 onward.
  Keep disabled until those gates pass.
- Setup, exact dependencies, migration/role requirements and the disposable single/shared
  auth regression suite: [MCP_AUTHORIZATION.md](../../docs/MCP_AUTHORIZATION.md).

## Calendar create/delete sync correction (local, pending deployment)

- Time-grid drafts previously reset the selected end to 10 AM; an evening event could
  reach Google as a reversed same-day range (`timeRangeEmpty`). Preserve draft dates
  and times, reject invalid ranges in form/API/mapper, and roll default ends past midnight.
- Migration `0102_calendar_delete_outbox` binds outbox rows directly to household and
  connection. `event_id` becomes SET NULL so delete snapshots survive local removal.
  Its household policy validates event and connection ownership; worker scans retain
  their existing explicit policy. Legacy undeliverable orphan intents are removed.
- DELETE locks the event, snapshots the Google destination/ID, cancels queued
  create/update work, and deletes locally in one transaction. An interrupted first
  create uses the same deterministic Google ID for cleanup. Import-only/non-owner
  deletes do not call Google. Recoverable failures remain queued and excluded from pulls.
  Malformed or missing/remapped destinations fail the run and are removed without a provider call.
- The worker retries durable Calendar work every minute (`google.calendar.push.scan`),
  records safe provider errors and keeps failed local edits from being overwritten by a
  pull. Status includes pending exports. The UI polls while visible and replaces the
  request acknowledgement with completion or an actionable failure.
- Outbox export holds event/mapping locks through the provider call to serialize first
  export with deletion and destination changes. Each request times out after 30 seconds,
  but a batch (up to 50 rows) and subsequent pulls can hold a transaction for minutes.
  Editing/deleting affected events may wait. A lease-based redesign needs versioned
  event/destination snapshots and delete cancellation; a claim alone loses this protection.
- Upgrade API and worker together using the deployment scripts, which pause them before
  migrations/recreation. Back up first; expect a brief maintenance interruption. A failed
  migration/grant check leaves them stopped for operator recovery, not an old-schema restart.
- Local tests and synthetic Google responses do not establish provider acceptance. After
  deployment, rehearse create, edit, delete, Google absence and repeat sync on the demo lane.

*Two live deployments: the single-tenant dogfood at `https://whome.whobrey.me`, and the private hosted Starter beta at `app.domi-ops.com` (`DEPLOYMENT_MODE=shared`, real Stripe, invite-only). Repo is public. Remaining launch work is the public hosted opening — [07_LAUNCH.md](./07_LAUNCH.md). Prefer bug fixes and hosted hardening over new module polish.*

## What is working (implemented paths)

- The public Caddy template includes explicit `www`, `www.app` and `www.demo`
  TLS hosts with 308 redirects to the canonical marketing/app/demo addresses.
  Hosted production was updated separately on 2026-10-26: all three aliases have
  working DNS, issued certificates and verified redirects preserving paths and
  query strings; marketing, app/demo login and app health remain HTTP 200.
  Existing installs require DNS records and a separate edit of their untracked
  live `Caddyfile`. See `docs/marketing/DNS_CUTOVER.md` for setup and smoke checks.

- Fixed-time vitals checks group complementary Withings entries around a reading
  within 30 minutes of the nearest slot, or an explicitly linked entry. Supplementary
  imports must be within 30 minutes of an anchor and never extend the session through
  chaining. Combined template metrics govern inferred completion; deliberate logs and
  skips retain precedence. Today shows mean BP from complete pairs, prefers the latest
  pulse recorded with BP (other pulse readings are a fallback), and shows original entries
  with timestamps; visible contributors get Counts for labels. This is derived on read,
  so existing imports need no backfill or migration. See `docs/HEALTH_CHECKS.md`.

### v0.11.2 release candidate

Patch cut for the merged UI control and report-export fixes in PR #302. Root
version/lockfile metadata and changelog are prepared for 0.11.2; no new migrations,
dependencies or environment changes since v0.11.1. Follow `docs/RELEASE_PLAN.md`
and record tag-workflow, hosted deployment and smoke receipts before publication.

### Control grouping and report exports (unreleased)

- Withings controls separate Sync now from a labeled Import history group whose
  period selector stays with its action on mobile and desktop. Sync now fetches
  changes; Import history rechecks the selected date range with existing dedupe.
- Report exports distinguish document format, cloud saves, file downloads and
  printing. School transcript CSV/cloud export share the selected student, with
  all-student CSV separate. Expense exports preserve Household/Me scope through the
  API; personal scope derives its member from auth. Calendar creation destination
  stays labeled on mobile, separately from visibility filters. See `docs/UI.md`.
- Export previews use the shared latest-request gate and a format/filter key;
  stale successes/errors cannot replace the current preview or unlock its actions.

### v0.11.1 worker packaging correction

The production worker image includes workspace-local dependencies and verifies
its Sentry import during the image build. The v0.11.0 image omitted this directory,
causing `ERR_MODULE_NOT_FOUND` before worker startup despite passing source-based QA.

### v0.11.0 release scope and acceptance

This release collects hosted subscription/storage hardening, adult invitations,
household archives, course copy/rescheduling, onboarding/marketing updates and the
isolated QA harness. Deploy migrations 0098-0101 with all application services.
Follow `docs/HOSTED_LAUNCH_ACCEPTANCE.md` for the billing/storage inventory,
pre-migration backup and rollback rehearsal. Code and local QA do not establish
that production maintenance has been performed.

The narrowed Google scopes must be deployed before recording the production-client
verification video. Recording, provider approval and fresh-grant/reconnect acceptance
remain separate from the software release; use
`docs/google-oauth-verification-demo-script.md`.

- Remaining dependency maintenance includes node-gyp 13 (Node 22.22.2+ for source
  development), Vitest 5.0.5 and the Sentry v11 web migration. Keep Drizzle's root
  override aligned with workspace requirements (`^0.45.4`); auth's hoisted adapter
  must resolve the ORM after both Node 22 and Node 24 clean installs.

- Web Sentry v11 uses the shared `dataCollection` privacy policy instead of the
  removed `sendDefaultPii` option. Explicitly disable queue-argument collection
  alongside request, user, database, AI and stack-context data; keep the event
  allowlist, attachment removal and disabled tracing/log/metric hooks.

- Dependency maintenance: React/React DOM 19.3.1 (including shared marketing
  peers), Tiptap 3.32.0, Better Auth 1.7.10, Nodemailer 10.1.1, BullMQ 6.3.15,
  Driver.js 1.10.1, S3 presigner 3.1152.0 and Capacitor Android 8.5.3. Dependabot
  groups routine patch/minor updates, preserving framework/editor groups and
  separate major upgrades. Validate lockfile changes under both CI Node 22 and
  application-image Node 24; a Node 22 install alone can miss Docker failures.

- Production Compose (hosted and self-host) checks API `/api/healthz` with a
  bounded Node fetch; new web containers wait for `service_healthy`. This gates
  startup only, not later API restarts or zero-downtime replacement.

### Local hosted QA harness

- `docs/HOSTED_LOCAL_QA.md`: `mise exec -- npm run qa:hosted` builds and starts a
  standalone checkout-owned lab with real authentication/RLS, source and restore
  databases, Redis/worker, private MinIO files, captured SMTP and signed simulated
  Stripe events. It runs hosted integration tests and browser subscription,
  invitation, permission and mobile-marketing journeys plus worker/archive checks.
- App/marketing/inbox/fixture guide default to localhost ports 13180-13183.
  `qa:hosted:down` retains data; `qa:hosted:reset` checks ownership before removing
  only lab containers and volumes. `.qa/hosted/runs/` retains local receipts.
- Startup waits for MinIO health; provider seed registration is bounded and runs
  before the database transaction commits. Checkout retries pending webhook
  delivery without creating a new subscription. Worker checks clean up their own
  source calendar, recurring rule and events on completion or failure.
- Teardown attempts all cleanup/resource finalizers and aggregates failures only
  after every step is attempted; an original check failure is retained as the
  cause. Restore storage prefixes are independent, and object deletion failures
  do not skip later objects or pages. CI covers listing/deletion/pagination
  failures, resource finalizers and ownership guards.
- Optional Google/Stripe sandbox credentials are supplied separately in ignored
  configuration. This does not establish production OAuth approval, payment
  configuration, public HTTPS behavior or release deployment.

### Hosted audit remediation

- Coverage and remaining acceptance gates: `docs/HOSTED_AUDIT_REMEDIATION.md`.
- PR #283 is merged; deployment and
  provider acceptance remain separate. Follow `docs/HOSTED_LAUNCH_ACCEPTANCE.md`.
- Migrations 0099-0101 add billing lifecycle/intents, adult invitations with retained
  revoked-member history, and missing Goals/recurring-bill tenant policies.
- Hosted writes/background work and recurring materialization stop after expiry;
  reads and permission-limited reports remain. Owners manage Stripe billing and
  can restart canceled subscriptions on the existing customer without a new trial.
- Course reuse creates undated drafts with categories/tests and no student history;
  bulk due-date changes require preview and reject submitted work or stale previews.
- Full-household private archives use a separate transfer key and tested empty-target
  restore. This is operator-assisted, not a private-data override for owners.
- New identity access/refresh tokens are encrypted; ID tokens are discarded. Legacy
  identity tokens and production Google approval still need operator acceptance.
- Cloud-first marketing, useful School/Health onboarding and guided demo entry are
  implemented. Product metrics and Sentry payloads are scrubbed; aggregate activation
  reports are opted-in, suppress small cohorts and do not establish paid retention.
- Migration 0098 adds tenant-isolated browser upload provenance. Browser PUT requires
  the issuing member's session, stores private objects, enforces bounded bodies and
  actual-byte quota under a household lock, and allows one attachment claim.
- School file references require issued School uploads; downloads reject Drive and
  foreign School namespaces. File responses sandbox untrusted content and force
  active formats to download. Existing objects require a legacy ACL review.
- Operator dry-run/apply tools and reconciliation limits:
  `docs/UPLOAD_STORAGE_MAINTENANCE.md`. No production maintenance is implied.
- Second-pass review corrected the hosted template to include the standalone
  calendar without Google credentials, required native purchase preflight to have
  webhook product/app allowlists, and added an empty archive restore database to CI.

### Health reports and loading (0.10.1)

- `ReportsHubClient` parses report kinds from `REPORT_KIND_LABELS` and maps Health panes through `HEALTH_REPORT_FOCUS_OPTIONS`; the API catalog and UI are checked together by `reports.test.ts`. Keep new kinds in both catalogs.
- Health and Reports share `HealthTrendsTab`. `VitalsMedicationExplorer` aligns individual readings and daily dose cells on household dates, defaults to a seven-day window, and scopes doses/changes to the chart's member. Daily scheduled doses reuse expected-slot adherence after pause/deletion exclusions; interval/PRN gaps are unknown, not inferred misses. Expectations reflect the saved schedule, not versioned dose edits. Exact dose-time details retain the existing 500-log cap; daily aggregates use all fetched logs.
- Loading fallbacks must render placeholders, never live client components with empty member/session props. `ContentSkeleton` covers routes, report panes and lazy chart chunks; Health report and trends responses are bound to filter keys and ignore obsolete requests.
- UI regression: `node scripts/verify-health-ui.mjs` starts isolated local Next/fixture-API ports 13105/14401, checks report kinds, delayed/stale/failing responses, day inspection, medication-only trends, Health/Reports parity and mobile width, then stops both processes. Uses Edge by default (`PLAYWRIGHT_CHANNEL` override); screenshots/logs go to a temporary directory. It does not access a household database.

### Platform

- Monorepo builds via Turbo (`npm run build`).
- Drizzle schema + SQL migrations (`packages/db/drizzle/`), including `school_submission_artifacts` (`0002`); `0017` drops `household_members.nickname` / `public_label`.
- **Hosted RLS (WHO-195/196):** `0038_rls_household_policies` + `0039_rls_context_policies`; `@domi-ops/db` `withHouseholdContext` / scoped db proxy; API `createTenantMiddleware`; worker sets context per job (`withWorkerScanContext` for cross-tenant scans). Docs: `docs/HOSTED_RLS.md`, ADR `003`.
- **Hosted entitlements (WHO-178):** `householdModuleCeiling` / `filterActiveHouseholdModules` in `@domi-ops/config`; settings PATCH capped by `household_subscriptions.modules_entitled`; session DTO filters nav modules; drive quota enforced when `DEPLOYMENT_MODE=shared|dedicated`; tenant middleware fails closed without `householdId` on hosted.
- **Hosted QA (WHO-198/197):** standalone lab `npm run qa:hosted`, `docs/HOSTED_LOCAL_QA.md`; existing `docker-compose.hosted.yml`, `npm run dev:hosted`, `npm run db:seed-hosted-qa`, `npm run test:hosted`; matrix `docs/HOSTED_TENANT_TESTS.md`.
- **Hosted ops (WHO-180):** `deploy/HOSTED_OPS.md` — monitoring, backups, incidents, capacity.
- **Charts (2026-08-25):** `apps/web/src/components/charts/` — recharts, lazy-loaded (`charts/lazy.ts`) so it's never in a page's initial bundle unless that page actually renders one (found and fixed a real regression: without lazy-loading, recharts leaked into every report route's bundle via a shared Next.js chunk, including Shopping which uses no charts). Palette is the dataviz skill's validated categorical reference instance, as `--chart-series-*` CSS vars in `globals.css`. Wired into Health (vitals trend, events-by-type), Expenses (spend trend, by-category — `monthlyTrend` existed in the API response but nothing rendered it before this), Chores (completions by person). School and Shopping reports don't have charts yet.
- **Telemetry (2026-08-25, docs/TELEMETRY.md):** opt-in, anonymized metrics — off by default on every deployment mode, toggled per household in Settings → Privacy (`households.telemetry_opt_in`, migration `0059`). `telemetry_events`/`telemetry_bug_reports` (`0060`) have no household_id/userId at all — not RLS-protected, same reasoning as `stripe_events`. Ingest is unauthenticated (`apps/api/src/routes/telemetry.ts`, `/api/telemetry/*`) since self-host instances phone home cross-origin to the central collector (defaults to `https://app.domi-ops.com`, override via `TELEMETRY_ENDPOINT`) — needed its own CORS rule registered **before** the global one, since Hono's cors() answers OPTIONS preflight itself without calling next(), so a later more-specific cors() can't override an earlier general one (caught by hand-testing a cross-origin preflight, not by typecheck). Client: `apps/web/src/lib/telemetry.ts`, booted from `AppChrome.tsx` only when opted in. Bug reports (`FeedbackCard.tsx` on `/profile`) are NOT gated by the toggle — sending one is its own one-time consent.
- `npm run db:migrate` and API Docker entrypoint apply migrations. New SQL must be registered in `packages/db/drizzle/meta/_journal.json` (see `03_RULES_AND_STANDARDS.md` â†’ Database migrations).
- **Demo seed (WHO-190 Phase 1):** `npm run db:seed-demo` — wipes/recreates `rivera-demo` household (Maria owner `demo@domi-ops.com`, default password `DemoRivera2026!`); Chicago-relative dates for calendar/school/chores; safety gate (`DEMO_MODE` / non-production / `--force`). Spec: `docs/marketing/demo-household-spec.md`.
- **Marketing screenshots (WHO-190 Phase 2):** `npm run marketing:capture-screenshots` — Playwright light+dark PNGs → `docs/marketing/screenshots/` + `apps/www/public/marketing/screenshots/`; landing on `apps/www` uses `@domi-ops/marketing-ui` `ThemeAwareScreenshot` (`<picture>` + `prefers-color-scheme`). Preview: `npm run dev:www` → `http://localhost:3002`.
- **Marketing site (WHO-134 / WHO-183):** `apps/www` — **live at `domi-ops.com`** (landing, `/pricing` with checkout enabled, `/privacy`, `/terms`, `/blog`, date-gated `/blog/rss.xml`, per-post share cards at `/blog/<slug>/og.png`, `packages/marketing-ui`). Deploy: `docker-compose.marketing.yml` + `deploy/Caddyfile.domi-ops.example`, part of `deploy/deploy-hosted.sh`. Preview: `npm run dev:www` → `http://localhost:3002`. ADR: `docs/adr/002-marketing-site-topology.md`.
- Zod env validation with production guards (`@domi-ops/config`).
- **Sentry (WHO-253 / WHO-292):** optional `SENTRY_DSN` — api + worker (`@sentry/node`); web browser + Next server (`@sentry/nextjs`, `SentryClientInit` via `GET /config/sentry` + `instrumentation.ts` / `onRequestError`). No-op when unset. Client DSN is public; web container gets it via compose `env_file`.
- Docker Compose dev stack: postgres, redis, minio, api, worker, web.
- Native `npm run dev` (default): `.env.example` / `DOMI_OPS_DEV_PROFILE=native` / `PORT=3000` / `PUBLIC_APP_URL=http://localhost:3000`; dev boot warns on OAuth port mismatch; `.env.docker.example` for compose web on :3001.
- **Store shell (WHO-286–291 / ADR 005):** Capacitor 8 app in `apps/mobile` (`appId: app.domiops`) — remote WebView of live `apps/web` after server URL + `/api/healthz` (CapacitorHttp; plain WebView fetch CORS-fails). Runtime `isNativeShell()` skips SW when deployed. Native Google+Apple idToken exchange, APNs/FCM (`0066`, FCM HTTP v1 preferred), RevenueCat webhook, Stripe blocked in native (`x-domi-native`), Profile account deletion. Spike: `docs/native-mobile-store-spike.md`; checklist: `store-assets/CHECKLIST.md`. Public submit waits on device-verified M2–M4 + Firebase/`google-services` + RC keys.
- Dashboard (WHO-234): glance tiles (chores, shopping, school, health) → today’s agenda + compact weather → household → month calendar below fold; weather via `/api/core/weather` (Open-Meteo). **WHO-313/314:** per-member dashboard layout (`household_members.dashboard_layout`) — drag-and-drop order, 1/2/3 column grid on `md+`, per-card column span (resize handle in Customize). Customize lives on the Dashboard title row. `null` / missing = default 2-col order. Legacy WHO-313 JSON arrays still load.
- Notice board: `NoticeBoardActions` in **`AppChrome` header** (authenticated) — **single megaphone control** with **Notices** + **Alerts** tabs (household notices + `user_notifications`); combined unread badge; 15s live poll + SW `postMessage` + foreground `showNotification` fallback; `?notices=1` / `?alerts=1` deep links; notice push mirror rows (`notice-*` tags) excluded from Alerts tab to avoid double-count; multi-notice feed + per-user read state (`notice_reads`); **Drive file attachments** when `drive` module on.
- **Web Push (optional):** VAPID env (`VAPID_*`); migration `0010_push_notifications`; `push_subscriptions` + per-type user flags; notify household on `POST /notices` (excludes poster); calendar/chore/budget/school/**health med** reminder scans in worker (household timezone via `@domi-ops/calendar-sync/household-time`; calendar scan 30m lookback); **calendar reminders target calendar lane recipients** (household lane → all members; private → owner + `calendar_shares` grantees); chore/school scans fire **due tomorrow**, **due today**, and **overdue** (24h cooldown on overdue re-notify); **chore due-today** uses **08:00 local morning digest** (`chore.digest.scan`) instead of per-item pushes; **in-app notification inbox** (`user_notifications`, **Alerts** tab in notice panel, deep links); **shopping recurring materialize** push (`pushShoppingRemindersEnabled`); **drive quota warning** push to owner/admin at `DRIVE_QUOTA_WARN_PERCENT` (`drive.quota.scan`); **health medication reminders** (`health.med.reminder.scan`, scheduled/interval meds, `pushHealthRemindersEnabled`) with **Taken/Skip actions** + HMAC action token (`POST /api/health/medications/push-action`); deep-link fallback `/health?medication=&action=&scheduledAt=&token=` (iOS PWA has no action buttons); all payloads use `data.url` (+ unique `tag`); inbox history persisted even when push unavailable; `sw.js` **v2** (`domi-ops-shell-v2`) + client refresh on push; stale subscriptions pruned on 404/410; profile **NotificationSettingsPanel** (device status + module-gated toggles); calendar tap → `/calendar?event={id}` opens event sheet (`GET /api/calendar/events/:id`); recurring materialized instances inherit `recurring_rules.reminder_offsets_json` (migration `0031`); Google pull/push maps event reminders when bidirectional; **custom reminder offsets** 1 min–1 week in event sheet + API normalize; HomeHub import maps `notify_minutes` / `reminder_minutes` / `alert_minutes` / `minutes_before` on `reminder` table when present.
- Linear: WHO team; projects/milestones/issues in `docs/LINEAR.md` (module backlog WHO-14â€“WHO-75 in `docs/MODULE_AUDIT.md`); agent workflow `.cursor/rules/linear-workflow.mdc`.
- **CI:** `.github/workflows/ci.yml` — typecheck, build, test on push/PR; `.github/workflows/publish-images.yml` — private GHCR images on main/tags (WHO-133); **`v*` tags also SSH-deploy hosted** via `deploy/deploy-hosted.sh` when `HOSTED_DEPLOY_SSH_KEY` is set (`deploy/HOSTED_OPS.md`). Droplet operators can apply pending migrations in the same script: `DATABASE_URL_ADMIN` in shell (`~/.bashrc`) + `deploy/deploy-hosted.sh --migrate`.
- **S3 / uploads:** MinIO in-stack (`S3_ENDPOINT=http://minio:9000`); **browser PUT** via same-origin `PUT /api/core/upload/:id?token=…` (HMAC; API streams to MinIO — drive, school artifacts, shopping receipts). `S3_PUBLIC_URL` optional for direct object URLs only.
- **Import validate:** `npm run import:validate` â€” fixture dry-run; no `DATABASE_URL` or Postgres required.

### Auth

- **Better Auth** (`packages/auth/src/better-auth.ts`): email/password + **username plugin** + optional Google OAuth; Drizzle `ba_*` tables (`0015`); `users.username` / nullable `users.email` (`0016`). Drizzle adapter `schema` keys must match `modelName` (`users`, `ba_sessions`, â€¦); `user.fields` maps BA `name`/`image` â†’ Drizzle props `displayName`/`imageUrl` (not SQL column names).
- Login UI: `/login` — email or username sign-in; optional Google; public owner sign-up gated by `ALLOW_PUBLIC_SIGNUP` (default **off** in production, API blocks `/auth/sign-up/*`); dev default on. Dogfood: import + Google claim + username provision in settings. Login card: brand lockup, 44px inputs/tabs, join callout when signup disabled.
- **Greenfield bootstrap (WHO-176):** when `DEPLOYMENT_MODE=single`, no household, and no HomeHub import — first owner via **`SETUP_TOKEN`** (min 16 chars in `.env`). **`/setup`** wizard: enter token → httpOnly grant cookie → email/password or Google sign-up; closes automatically after first household exists. **`npm run bootstrap:owner`** headless CLI (`@domi-ops/auth`). API: `GET/POST /api/setup/status|unlock|access`; auth gate allows sign-up/OAuth when `needsSetup` + valid token/grant. Docs: `docs/SETUP.md`.
- **OSS launch docs (WHO-172 / WHO-175):** `docs/SECURITY_REVIEW.md` (pre-launch security pass); `docs/TROUBLESHOOTING.md` (stranger onboarding failure index); `README.md` + `SETUP.md` audited for greenfield bootstrap (no `ALLOW_PUBLIC_SIGNUP` flip).
- **Landing (`/`):** redirects to `/login` (unauthenticated) or `/dashboard` (session). Marketing landing lives on `apps/www` (`npm run dev:www`, port 3002).
- **Demo playground (WHO-190 Phase 3):** `DEMO_MODE=true` on `apps/web` — banner in `AppChrome`, login shows demo credentials, API blocks sign-up; nightly reset via `deploy/demo-reset.cron.example` + `npm run db:seed-demo`. Target host: `demo.domi-ops.com`.
- **Household provisioning:** `POST /api/core/household/members/provision` (owner/admin) creates username-only members (`provision-member.ts`, no synthetic email).
- **Email verification:** Better Auth `emailVerification` + optional SMTP (`SMTP_*`, `EMAIL_VERIFICATION_REQUIRED`); dev logs link when SMTP unset (`packages/auth/src/mail.ts`).
- **Post-import join:** session hook moves users onto the **import marker** household; stubs claimed via **`users.import_claim_email`** + `import_records` (`homehub_claim_email`) from HomeHub **`config.yml`**, then Google display name / username fallback. Optional deprecated env: `HOUSEHOLD_MEMBER_EMAIL_MAP`. **Single-tenant:** live import targets the **oldest** household when one already exists.
- Whome session DTO: `GET /auth/session` (household member context for API/UI). Signed-in-but-no-household returns `{ authenticated: false, needsHousehold: true, pendingEmail }` (distinct from logged-out).
- **Hosted no-household handling (WHO-277/278/279):** on `DEPLOYMENT_MODE=shared|dedicated`, a user who authenticates (e.g. Google on `/login`) before checking out no longer blank-screens. `ensureHouseholdMembership` returns without throwing for non-single deployments with no household; web middleware + `/login` redirect `needsHousehold` sessions to `${PUBLIC_MARKETING_URL}/pricing?checkout=finish` (fall back to `/login?error=no-household` notice with no marketing URL). `POST /api/billing/hosted-setup/complete` **attaches** a pre-existing memberless user (orphan Google account) as household owner + adds a credential fallback login — **but only when the request is signed in as that same user** (`c.get("userId") === existingUser.id`, else `signin_required`); the Stripe checkout email is not treated as ownership proof. Brand-new-user creation from the checkout email is unchanged (no account to hijack yet — pre-existing, tracked for the email-verification hardening follow-up). "Checkout with password first, then Google" links via Better Auth's default implicit account linking (Google returns a verified email, the seeded row is `emailVerified: true`) — no `trustedProviders` config. `apps/web` has `error.tsx` / `global-error.tsx` / `not-found.tsx`; `signIn.social` passes `errorCallbackURL: /login?error=oauth`.
- **Hosted checkout identity + dedup (WHO-285):** `POST /api/billing/checkout` reads `c.get("userId")` — the marketing pricing form POSTs cross-subdomain but the `app.domi-ops.com` session cookie still rides along (same-site under the shared `domi-ops.com` registrable domain). A signed-in caller who **already has a household** is redirected to `/dashboard` (no session created). Otherwise it stamps `client_reference_id` = userId (+ `subscription_data.metadata.whomeUserId`) on the Checkout Session; no `customer` is passed, so each checkout gets its own Stripe customer (one subscription per customer keeps the webhook lifecycle handlers, which filter by `stripeCustomerId`, unambiguous). The `checkout.session.completed` webhook validates `client_reference_id` against `users`, attaches that user as owner directly (they skip the `/setup` wizard), and `resolveOrProvisionHousehold` reuses a household only by exact Stripe customer or by the `client_reference_id` user's existing membership — **never by a Checkout-typed email** (payer-controlled, could point at another tenant). `hosted-setup/complete` and `hosted-setup/validate` only act on / disclose a session when `session.client_reference_id === c.get("userId")` (session ids leak via the `/setup` URL); an anonymous session still uses the email path with the existing `signin_required` guard. Before this, one person checking out twice (or once per device, or with a different email than their login) got N Stripe customers + N households + a forked account. Follow-ups tracked on WHO-285: persist `customer_email` on `household_subscriptions` for a safe email-based dedup; enforce one checkout/subscription per user (a fast double-submit can still leave an orphan trial); "resume checkout" detection on `/pricing?checkout=finish`.
- **Google login (dev):** `127.0.0.1` → `PUBLIC_APP_URL` host redirect (`canonical-dev-host.ts`, reads `Host` header); auth proxy forwards `Set-Cookie` via `getSetCookie()`; `auth-client` omits `baseURL` (browser origin default).
- **Google Calendar token refresh:** `invalid_grant` → `token_revoked` API + `CalendarCredentialsError` in worker; reconnect in calendar settings.
- Calendar OAuth remains separate (`/auth/google/calendar/*`); state in Redis. **`createAuthMiddleware` must run before calendar routes** so `/start` sees session (WHO-84).

### Web UI (`apps/web`)

- **Design system:** Expanded tokens in `globals.css`; `components/ui/*` including Modal/Sheet/Drawer (native `<dialog>`), StatTile, Avatar, Breadcrumb, ListItem, Checkbox, RadioGroup, LinkButton; Inter via `next/font`; lucide-react nav icons.
- **Shell:** Icon-only desktop header nav (`lg+`, single row); **coarse-pointer 44px hit targets** on desktop icon nav (`[@media(pointer:coarse)]` on `NavLink`); **All modules** labeled drawer on desktop (`lg+`, `LayoutGrid`); **Notices** megaphone in header chrome; labeled nav in mobile drawer (`< lg`); accent active bar; user menu (ARIA); `--header-height` includes `safe-area-inset-top` for sticky calendar offsets; safe-area padding on header/main; **44px touch targets** on mobile `IconButton`; header gradient; breadcrumbs on school detail routes; **PageHeader** `descriptionVisibility` (`desktop` default — subtitle `lg+` only); **PageHeaderActions** overflow menu when 2+ actions below `md`; **Reports** nav (`BarChart3`, `/reports`) **last in `APP_NAV`** (WHO-241); **Drive** nav (`FolderOpen`, `/drive`) between Notes and Health — hidden when household `drive` module off (session `modulesEnabled`); **Health** nav (`Heart`, `/health`) before Expenses — hidden when `health` module off; **Profile onboarding banner** dismiss persisted per member (`localStorage` `domi-ops:profile-onboarding-dismissed:{memberId}`).
- **Responsive polish (audit pass):** dashboard/profile `md:grid-cols-2`; glance tiles 2 cols `sm+`, 3–4 cols at `xl` when modules on; notice board icon-only trigger on `max-sm`; calendar event sheet date/time stacks on narrow screens; shopping/chores/notes add forms **collapsible on desktop** (`CollapsibleAddForm`, always open below `md`); calendar filter pills min 44px height in mobile sheet.
- **Public pages:** `/privacy` and `/terms` — shared hosted+self-host copy from `@domi-ops/marketing-ui` (WHO-182); login footer; Google OAuth.
- **Ethics statement:** `/ethics` on marketing and app, linked next to Privacy and Terms. The shared statement covers household privacy, AI access and voluntary research participation.
- **OSS docs:** `docs/SELF_HOST.md`, `docs/SETUP.md`, `docs/TROUBLESHOOTING.md`, `docs/SECURITY_REVIEW.md`, root `CONTRIBUTING.md`, `package.json` `license: MIT`.
- **Calendar:** `/calendar` â€” Month, Week, Day, Agenda; shared scrollable 0â€“24h time grid (`CalendarTimeGrid`, `fillViewport` + `--calendar-chrome-height` measured on sticky toolbar via `useMeasuredCssVar` for week/day; **all-day band height** measured via `ResizeObserver` so day headers stick below dynamic all-day rows); multi-day all-day span (`calendar-event-span.ts`, continued chip styling); desktop week/day â€” click slot to create, drag + resize editable timed events, **all-day drag** across columns; GET/PATCH/POST events â€” full DTO (`description`, `endDate`, `categoryKey`, `timeZone`, `reminderOffsets`, `repeatRule` daily/weekly/monthly); `POST .../duplicate`; GET span overlap query; **event sheet** â€” description, dates/times (timed start change auto-adjusts end via `event-form-times.ts`; all-day unchanged), calendar, **per-calendar category** (color from category when set), TZ, repeat builder, reminders, series delete scope; **event categories** scoped by `calendar_id` (migration `0014`) + `GET/POST/PATCH/DELETE /api/calendar/event-categories` (GET backfills default **General** per calendar); manager in Calendar settings; **category filter pills** (`domi-ops:calendar-hidden-categories`); category color fallback on grid/agenda; **compact filter chrome** â€” single sticky toolbar row (`CalendarFilterBar`: inline write-to + Filters sheet for calendars/categories with search; `sessionStorage` hidden calendars, `localStorage` default write calendar); search + new event + view nav in same sticky region (`CalendarPageClient`); **calendar manager** in Google sheet; **recurring** â€” HomeHub `recurring_reminder` import, extended RRULE materialize (timed + MONTHLY subset), drag/delete `recurringScope`; **calendar reminder push** â€” `calendar_event_reminders`, worker `calendar.reminder.scan` (5m), profile `pushCalendarRemindersEnabled`; **calendar overlays** â€” virtual read-only chips merged into `GET /api/calendar/events` (`apps/api/src/lib/calendar-overlays.ts`) for school assignment due dates (`overlay:school:{id}` â†’ `/school/assignment/{id}`) and health events/meds when modules + user prefs enabled; overlay filter pills (`domi-ops:calendar-hidden-overlays`); overlay click navigates via `deepLink` (not editable); profile **Calendar overlays** defaults on `users`; dashboard month calendar inherits same API + overlay deep links; parity matrix `docs/CALENDAR_EVENT_PARITY.md`; Google sheet sync mode + bidirectional push; mobile Month + Agenda; **import wizard** (`CalendarImportWizard`, auto-open `?connected` / `?import`); **setup banner** (`CalendarSetupBanner`, dismiss `domi-ops:calendar-setup-dismissed`); **Connect Google** uses `AnchorButton` / full-page nav to `/auth/google/calendar/start` (not Next `Link` â€” OAuth redirects require document navigation); login OAuth preserves `?next=` for calendar connect; sync progress polls `GET /api/calendar/sync/status`.
- **Dashboard (WHO-234 home rethink):** **Today at a glance** — chores + shopping (core) + school/health when modules on (`GlanceTile`; Drive removed from glance); tiles sorted warning→default→success; mobile hides all-clear tiles when actionable work exists; 2-col grid (no 4-across squeeze); lean APIs `/api/core/chores/glance`, `/api/core/shopping/glance`, `/api/school/glance`, `/api/health/glance`; health late doses use warning tone. **Today’s schedule** (`TodayAgenda`) — timed first, cap 2 all-day. **Compact weather** strip (quiet empty state). **Household** presence. **Month** calendar demoted below fold. **Schedule Conflict Checker** (WHO-308, `ScheduleConflictChecker.tsx`, full-width block gated on `calendarModuleEnabled`) — point-in-time or range date/time form, optional one-off drive-time buffer (not persisted) via `GET /api/schedule-conflicts/check` (`apps/api/src/routes/schedule-conflicts.ts` + `lib/schedule-conflicts.ts` orchestration, pure overlap math in `lib/schedule-conflict-math.ts`); returns **red** (literal event overlap), **yellow** (a manual per-event drive buffer or the check's own ad-hoc buffer encroaches without a literal overlap), and an informational **meds** list (reuses `buildMedicationDoseOverlays`, never buffer-adjusted, ±30min tolerance for point-in-time mode only); `calendar_events.drive_buffer_before_minutes` / `drive_buffer_after_minutes` (migration `0069`, nullable, manual entry — no geocoding) editable via event sheet's collapsible "Drive buffer" section (hidden when all-day or recurring — `POST` rejects buffers on recurring creates because `recurring_rules` and the materializer don't carry them yet; API validates whole minutes 0–1440 via `lib/schedule-conflict-input.ts`, DB has non-negative CHECKs, `duplicate` copies them; check endpoint returns 400 on malformed dates/times/timezones or a reversed range); native-event range query extracted to shared `lib/calendar-native-events.ts` (`listNativeCalendarEvents`, also used by `GET /calendar/events`).
- **Profile & household settings:** `/profile` â€” card-grid editor (identity, presence, preferences, integrations, notifications) with two-column layout on large screens and sticky save bar on mobile; **Google Calendar connect status** (`ProfileCalendarConnect`, `GET /api/calendar/status` + `/connections`); `AccountSettingsNav` tabs to `/settings` for owner/admin (no duplicate admin link in editor); **scroll-to-top FAB** (`ScrollToTopFab`) on profile + settings after ~200px scroll. `/settings` â€” role-guarded household name, slug, timezone, **module toggles** (`GET/PATCH /api/core/household/settings` â€” `modulesEnabled` + `availableModules`; core always on; capped by env `MODULES_ENABLED`), **member list + role dropdown** (`HouseholdMembersPanel`, `PATCH /api/core/household/members/:id/role` â€” owner/admin guards, last-owner protection, username provisioning + invite copy for email/Google join), **integrations health panel** (`HouseholdIntegrationsPanel`, `GET /api/core/household/integrations` â€” Google login/calendar, VAPID, S3); user menu links **Your profile** + **Household settings**. Profile fields: display name, presence + message, temperature unit, notice push opt-out + per-browser enable, **calendar/chore/budget/school reminder push** toggles (`pushCalendarRemindersEnabled`, `pushChoresRemindersEnabled`, `pushExpenseBudgetAlertsEnabled`, **`pushSchoolRemindersEnabled`** — enabling any type can trigger device subscribe via `ensurePushSubscribedWhenEnabling`); avatar upload (JPEG/PNG/WebP â†’ 256Â² WebP on S3, `GET /api/core/avatars/:memberId`).
- **PWA:** `manifest.ts` + logo PNG icons (`/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `/favicon.png`); `PwaRegister` shows **Update available — Reload** banner on SW update; `sw.js` cache `domi-ops-shell-v1` with activate purge; `/sw.js` `Cache-Control: no-cache`.
- **Reports hub (WHO-155):** `/reports` — title-only page chrome; **mobile module/kind pill picker** in card (`lg:hidden`); desktop sidebar unchanged; shared **`ReportExportSheet`** on every report (Save to Drive, Google Drive, Google Docs, Download CSV/JSON/YAML, Print). Module list pages link via **`ModuleReportsLink`**.
- **Core lists:** Shopping/chores/notes/expenses use ListItem, Checkbox, SectionHeader, EmptyState icons; **expenses** month StatTile links to `/expenses/reports`, **edit sheet** (`ExpenseEditSheet`), delete confirm, **category Combobox** (`GET /expenses/category-suggestions`), **monthly budgets** with Household|Personal tabs (`expense_budgets.member_id` null = household; set = personal owner), **attribution** (`expenses.member_id`), **shares** (`expense_budget_shares` read|write; `PUT /expenses/budgets/:id/shares`), spend-vs-target progress, budget threshold **Web Push** (80%/100%, worker `expense.budget.scan` 30m — household fan-out vs personal owner+write sharees; profile `pushExpenseBudgetAlertsEnabled`), **spending reports** at `/expenses/reports` (`GET /expenses/reports?month=YYYY-MM&scope=household|personal` — Household|Me toggle); **recurring bills** (WHO-334, `expense_recurring`, migration `0077`; `RecurringBillsSection` on `/expenses`; `GET/POST/PATCH/DELETE /expenses/recurring`) — weekly/biweekly/monthly/quarterly/yearly templates stepping from a fixed `anchor_date` (`billDateAt` clamps to month end, so the 31st returns after February), posted into `expenses` with `recurring_id` by `materializeDueBills` on household-today before every expenses read (list, glance, budgets, reports, recurring), unique `(recurring_id, expense_date)` so racing loads post once, catch-up capped at 24; creating with a past start date, rescheduling, or resuming schedules the next due date ≥ today and never back-fills; balances spike doc `docs/EXPENSES_BALANCES_SPIKE.md` (defer build). **Shopping** (`ShoppingList`): item + aisle autocomplete (`GET /api/core/shopping/suggestions`, `aisle-suggestions`), optional aisle/qty/unit/notes/cost on add/edit, aisle badge + group-by-aisle toggle, recurring templates (`shopping_recurring`, check-on-load materialize on `GET /shopping`), clear purchased â†’ trip history (`POST /shopping/clear`) with optional receipt presign (`POST /shopping/receipt/presign`), per-item/trip cost + optional Groceries expense; reports at `/shopping/reports` (`GET /shopping/reports`); `tags_json` aisle prefix `aisle:` via `apps/api/src/lib/shopping.ts`; migrations `0019_shopping_quantity`, `0020_shopping_expansion`. **Chores** (`ChoresList`): filter All/Open/Overdue, `?highlight={id}` row highlight for dashboard deep links, **list filter + group-by-list** (`list:` tag prefix in `tags_json`, mirrors shopping `aisle:`); inline due-date edit, **edit sheet** (`ChoreEditSheet`; title/list/due/tags/priority/assignee; **Make recurring** section promotes open one-off chores â†’ template with interval picker), tag + **list** combobox suggestions (`GET /chores/list-suggestions`), priority + assignee on add, recurring templates (**daily**/weekly/biweekly/monthly, materialize on `GET /chores` and `GET /chores/glance`); an open recurring instance **rolls forward** to the latest occurrence ≤ household-today and adds the skipped occurrences to `chores.missed_count` (WHO-328, migration `0074`) — so a weekly chore is overdue only until its next occurrence, a daily one never more than a day; **Household Karma** points + streaks on completion, late completion earns a **Catch-up bonus** (API timing value is still `redemption`); karma leaderboard + completion banner; PATCH returns `completion` karma payload; worker `chore.reminder.scan` (5m) with overdue push copy + profile opt-out; reports at `/chores/reports` (`GET /chores/reports`, `GET /chores/karma`); HomeHub import maps `todo_list` â†’ `list:` tag (not description prefix); parity matrix `docs/CHORES_PARITY.md`; migrations `0021`/`0022`. **Notes** (`NotesList`): **required title** on create/edit (input above `MarkdownEditor`; card heading with content excerpt when collapsed), **pin to top** (`pinned` boolean; `aria-pressed` toggle on list card + edit sheet; sort `pinned DESC`, `created_at DESC`), **Markdown** compose (`MarkdownEditor` Write/Rich/Preview tabs â€” Rich = TipTap WYSIWYG via `@tiptap/markdown`; Preview = `react-markdown` + GFM), expand/collapse with plain-text excerpt, **edit sheet** (`NoteEditSheet`), **tags** on create/edit (comma input + datalist suggestions; chips on cards), **search + tag filter** on `/notes` (`GET /notes?q=&tag=` server-side over visible notes; `q` matches title **and** content; labeled search input; keyboard-friendly tag filter chips), **visibility** toggle on create/edit (`private` | `household`; lock vs users badge on cards), **per-member sharing** on private notes (`NoteSharePicker` checkboxes; `note_shares` junction; shared recipients read-only with â€œShared with youâ€ badge), **Drive attachments** when `drive` module on (`DriveObjectPicker` in `NoteEditSheet`; chips on cards; `GET /notes` includes `driveAttachments`), **inline Drive embed autocomplete** — type `[[` in `MarkdownEditor` (Write + Rich) when drive module on → debounced `GET /drive/objects?q=` dropdown (popover portals into open `<dialog>` sheet — WHO-132); select inserts `[[drive:uuid|filename]]`; **drag attachment chips** from edit sheet into editor inserts embed syntax (`drive-embed-drag.ts`); builds on WHO-125 + Insert embed button, author + timestamp footer; `GET /notes` returns own private + shared-with-me + all household notes; `GET /notes/tag-suggestions`; POST/PATCH accept `title`, `pinned`, `tags`, `visibility` + `sharedMemberIds`; PATCH returns updated `note` DTO with `title` / `pinned` / `tags` / `isOwnedByMe` / `sharedWithMe`; parity matrix `docs/NOTES_PARITY.md`; migration `0026_notes_title_pin`. **Drive** (`DriveList` at `/drive`): pin/tags/search (Notes parity), `?highlight={id}` row highlight for dashboard deep links, **folder browser** (`DriveFolderBar` breadcrumb + create/rename/delete), upload file (presign→PUT→create) + add link (`kind=link`) **into current folder** with “Uploading to: …” indicator, **drag-and-drop multi-file upload** (page overlay + list/form drop zones; per-file progress), **move objects** via edit sheet folder picker + drag item onto folder cards/breadcrumb root, edit sheet (title/description/tags/pin/visibility/folder + private `NoteSharePicker`), role read/write guards + read-only UI, `DriveObjectPicker`/`DriveAttachmentChips`, file proxy download + link open in new tab; module-gated nav/API; config `DRIVE_*` env vars.
- **Tests:** `apps/web/src/lib/color-contrast.test.ts`, `apps/web/src/lib/markdown.test.ts`, `apps/web/src/lib/note-visibility.test.ts`, **`apps/web/src/lib/drive-embed-autocomplete.test.ts`**, **`apps/web/src/lib/drive-embed-drag.test.ts`**, `apps/api/src/lib/notes.test.ts`, **`apps/api/src/lib/expenses.test.ts`**, **`apps/api/src/lib/expense-budget-access.test.ts`**, **`packages/calendar-sync/src/budget-alert-recipients.test.ts`**, **`apps/api/src/lib/drive.test.ts`**, **`apps/api/src/lib/drive-permissions.test.ts`** in Vitest.
- **Docs:** `docs/UI.md`

### Core module

- API: `/api/core/weather` â€” `date`, `dayHourly`, `cached`, `source`, errors (`forecast_unavailable`, `location_outside_us_fallback`, `needsLocation`); `/api/core/chores/glance`; **`/api/core/shopping/glance`**; extended `/api/school/glance`; dashboard notice + home status PATCH; profile `temperatureUnit`, `pushNoticesEnabled`, `pushCalendarRemindersEnabled`, `pushChoresRemindersEnabled`, **`pushExpenseBudgetAlertsEnabled`**; **`GET/PATCH /household/settings`** (owner/admin â€” name, slug, timezone, **`modulesEnabled`** + **`drivePermissions`** JSON capped by env); **`GET /household/integrations`** (owner/admin read-only â€” Google OAuth, calendar sync household stats, VAPID, S3); **`PATCH /household/members/:memberId/role`** (owner/admin â€” last-owner guard; admins limited to member/child/guest); **`POST /household/members/provision`**; **`GET /household/members`**; `/api/core/push/*` subscribe + VAPID public key; Web Push on new notice; shopping/chores/notes/expenses CRUD (`apps/api/src/routes/{shopping,chores,notes,expenses}.ts`); expenses also **`GET /expenses/category-suggestions`**, **`GET /expenses/reports?month=&scope=household|personal`**, **`DELETE /expenses/:id`**, PATCH returns `expense` DTO (incl. `memberId`), **`/expenses/budgets`** CRUD + spend summary (household + personal + shares), **`PUT /expenses/budgets/:id/shares`**, POST/PATCH expense triggers budget alert check; shopping also exposes suggestions, aisle-suggestions, recurring CRUD, clear-with-trip/receipt/expense, reports, serialized `aisle`/`tags`/`quantity`/`unit`/`notes`/`cost`, and legacy bulk delete checked; chores exposes tag-suggestions, **list-suggestions**, recurring CRUD, **`POST /chores/:id/make-recurring`** (promote open one-off â†’ template; 409 if already recurring or completed), karma (`GET /chores/karma`), reports (`GET /chores/reports`), serialized `list`/`tags`/`priority`/`assigneeMemberId`, extended PATCH with completion karma payload; notes exposes visibility-filtered list (own `private` + `note_shares` + all `household`), optional `q`/`tag` query filters (`q` matches title + content), pinned-first sort, `GET /notes/tag-suggestions`, POST/PATCH `title` + `pinned` + `tags` + `visibility` + `sharedMemberIds`, serialized note DTO with `title`/`pinned`/`tags`/`isOwnedByMe`/`sharedWithMe`; **Drive** (`apps/api/src/routes/drive.ts`) — `GET /drive/access` (member-readable; also carries `publicSharesEnabled`, WHO-343), `POST /drive/presign`, `GET/POST/PATCH/DELETE /drive/objects` (`pinned` list filter), `GET /drive/objects/:id/file` (authenticated proxy), `GET /drive/tags/suggestions`, `drive_references` CRUD + entity write guards; visibility + shares mirror notes; role read/write via `drive_permissions_json`; file upload tracks `households.storage_used_bytes`; **`POST /notices`** accepts `driveObjectIds`; notes list includes `driveAttachments`; **`GET /household/roster`** (all members â€” memberId + label for share/assignee pickers).
- DB: migrations `0007`–`0030` (through `0014` calendar categories/reminders; `0019`â€“`0020` shopping quantity + expansion; `0021` chores expansion; `0022` chore karma/completions; `0023` notes `visibility` + `created_by_user_id`; `0024` `note_shares`; `0025` notes `tags_json`; `0026` notes `title` + `pinned`; **`0027` `expense_budgets` + `expense_budget_alert_sent` + `users.push_expense_budget_alerts_enabled`**; **`0028` Drive tables + `households.storage_quota_bytes` / `storage_used_bytes`**; **`0029` `households.drive_permissions_json`**; **`0030` `users.push_school_reminders_enabled` + `school_assignments.due_reminder_sent_at`**). Journal includes `0013_event_categories_reminders` before `0014` (was missing â€” fresh DBs failed on `0014` ALTER). **`0053_personal_expense_budgets`** — `expenses.member_id`, `expense_budgets.member_id`, `expense_budget_shares`, alert_sent scoped by member, partial uniques + RLS.
- UI: interactive `/dashboard`, `/shopping`, `/shopping/reports`, `/chores`, `/chores/reports`, `/notes`, **`/drive`**, `/expenses`, `/expenses/reports`.

### School module

- API: classes CRUD (PATCH term/teacher/schedule/archived), enrollments, assignments CRUD (incl. `categoryId`, `allowLate`, **`maxAttempts`**, **`POST /assignments/:id/duplicate`** → draft copy + materials), school-wide **`GET /assignments?filter=due|overdue`** for role-visible published urgent work, **`school_assignment_materials`** CRUD + role-filtered visibility, freeze on first submission for `is_test` materials (S3 PDF/text snapshot; **Google Docs export via teacher `google_docs_connections`** — WHO-206–208), **`GET /api/core/google/docs/picker-session`**, **`GET /assignments/:id/materials/:materialId/snapshot`**, **`POST /assignments/:id/submissions/ensure`**, **`GET /classes/:id/gradebook`**, categories CRUD, submit (`turn_in_count`, `attempts_exhausted`, **`material_freeze_failed` / `google_docs_token_revoked` on Google test freeze**), grade, artifacts (`school.ts`); **student Google workflow (WHO-209–212):** `GET /assignments/:id/google-readiness`, `GET /assignments/:id/google-copies`, `POST /assignments/:id/materials/:materialId/start-copy` (teacher share + student `files.copy`), `POST /submissions/:id/google-artifacts` (Picker submit + L1/L2 lineage), `school_submission_google_copies` table, artifact `google_doc` type + `lineage_status`; hardened artifact POST/DELETE auth; **`GET /api/school/context`** + role-scoped **`GET /classes`** / **`GET /glance`** (archived excluded by default); per-route **`access`** object from `apps/api/src/lib/school-access.ts` (household role + enrollment role). **Assignment due push:** worker `school.reminder.scan` (5m), `school_assignments.due_reminder_sent_at`, profile `pushSchoolRemindersEnabled`; notifies enrolled students without submission; deep link `/school/assignment/{id}`; only when household `school` module enabled.
- UI: **role-aware** (WHO-47) — view banner on `/school`; admin/staff see create class + full roster/gradebook; **student** sees enrolled classes only, own progress, submit workflow, no teacher actions; **observer** read-only. Assignment sheet includes **materials manager** (Domi Ops Drive + **Google Picker** + external URL; role/test/visibility toggles; **strict content check** on Google tests), **max attempts**, **Allow late submissions** toggle (default on), category picker when categories exist; assignment detail **Materials** card (**Start test** / **Open your copy** for Google tests) + **Google Docs connect banner** + attempts remaining; **Drive attach** on submission when `drive` module on (link/upload parallel to legacy artifact upload); **Submit via Google** Picker on **every** student work card (WHO-227 — not only Google tests; `materialId` only when attaching a Google test copy); teacher **Student work** shows Google artifacts + lineage badges. **Class assignment list (WHO-191):** client refetch on mount + SSR `no-store`; edit sheet syncs form when opened; filter/sort controls; teacher duplicate/delete actions.
- Routes: `/school`, `/school/assignments?filter=due|overdue`, `/school/reports`, `/school/class/[id]`, `/school/class/[id]/gradebook`, `/school/assignment/[id]` â€” conditional sections per `SchoolClassAccess`; assignment detail uses kid-friendly student turn-in flow (unified work card, plain-language status, upload-first with artifact preservation on save); **past-due turn-in allowed** (`allow_late` default true; `POST â€¦/submit` sets `is_late` when `submitted_at` > `due_at`; UI overdue/late badges); teachers get **Student work** card with file list, image previews, and `GET /api/school/artifacts/:id/file` for authenticated download/view.
- **Gradebook matrix:** assignments down the left (sticky), students across the top â€” suited to homeschool (few students, many assignments). **`GET /api/school/reports`** + `/school/reports` â€” by class, by student, **category-weighted** grades, **open work digest**, **progress over time**, **transcript CSV export**; optional `?term=` filter. **Weekly schedule** tab (WHO-153): Monâ€“Fri in household TZ, group by subject/class/**day** (single week) or **week & day** (date range); same grouping on chores/shopping/expenses weekly reports; export preview + Domi Ops Drive / Google Docs / Google Drive.
- Parity matrix: `docs/SCHOOL_PARITY.md` (WHO-41).
- **School on calendar:** assignment `due_at` (visibility `assigned` or `closed`) appears as read-only overlay chips when `school` + `calendar_sync` modules on and user pref `calendarOverlaySchoolEnabled` (default true); role-filtered via `school-access.ts`. Assignments without a due date are omitted from calendar + weekly schedule reports.
- Manual QA runbook: `.cursor/runbook/05_SCHOOL_QA.md` (smoke routes, WHO-41â€“48 matrix, import SQL checks).
- Import: `school_submission_artifact` â†’ `school_submission_artifacts` + S3 keys from file mapper; re-import hydrates `idMap` from `import_records` (school + files mappers).
- **Phase 4 (native test builder — WHO-213–221):** ADR Accepted. Teacher editor full-page (WHO-218). Student **Take test** (WHO-215). Auto-grade + review (WHO-216/220). **WHO-217:** `POST …/export-google-doc` (one-way Docs backup + answer-key option). **WHO-219:** `convert-native-preview` / `convert-native` from Google Doc or Domi Drive → new `native_test` (non-destructive) + review modal. **WHO-221:** new-assignment material actions background-save in place; **Import Google test** runs Picker → attach → parse/review → native editor without close/reopen churn. **Google Picker vs Sheet:** `openGooglePicker` suspends open top-layer `<dialog>` hosts (sheet/drawer/modal) while Picker is visible, then restores — z-index alone cannot beat `showModal()` top layer.
- **Google Docs OAuth (WHO-228):** Docs/Drive connect scopes are **`drive.file` only** (no sensitive `documents` scope) for Family Link supervised accounts. Exports create Docs via Drive upload+convert. Users who connected before must **reconnect Google Docs** after deploy.

### Health module

- API: `/api/health` (`household-health.ts`, `requireHouseholdModule(..., "health")`) — events CRUD (`health_events` + `health_event_shares`), **`GET /events/:id`**, medications CRUD (`scheduled` | `prn` | **`otc`** | `interval`), `POST /medications/:id/log`, **`POST /medications/push-action`** (HMAC token; no session — WHO-235), `GET /glance`, **`GET /reports?from&to&memberId`**, `GET /medications/:id/logs`, **`DELETE /medications/:id/logs/:logId`** (undo a dose — WHO-280), **`PATCH /medications/:id/logs/:logId`** (edit a dose's taken time / status — WHO-340), **`POST /doses/batch`** (ad-hoc "Take all", one conflict-safe pass — WHO-280).
- **Dose logging (WHO-280):** `recordDose` (`apps/api/src/lib/health-med-logging.ts`) is the **only** writer of `health_medication_logs`; every path (individual log, per-med push, group `/log-all`, group push, `/doses/batch`) goes through it. Partial unique index `health_medication_logs_instant_unique` on `(medication_id, scheduled_at) WHERE scheduled_at IS NOT NULL` (migration `0065`) is the DB backstop; **as-needed** kinds **`prn` + `otc`** (null `scheduled_at`) are exempt. **Conflict rule:** `source: "single"` (Taken/Skip buttons, per-med push) **overrides** a prior log for that instant — tap Skip then Taken and it flips. `source: "bulk"` (group / "Take all") only **fills gaps** — an already-logged dose, taken or skipped, is left alone. So a manual skip always beats a later group Take-all.
- **Editing a dose (WHO-340):** `PATCH /medications/:id/logs/:logId` takes household-local `date` + `time` (like events) and `status` (`taken`/`skipped`, slotted doses only). The linked "Took <med>" event's `started_at` moves with it; changing to skipped deletes it. Interval meds move `scheduled_at` too, via `intervalSlotShiftsForEdit` (`@domi-ops/calendar-sync`): `last_taken` → the log's slot follows its new time; `schedule_grid` + `first_taken` → editing the grid's first take shifts every slot already logged on that grid by the same delta (otherwise the old slots come back as pending); fixed-start grids don't move. A med in an interval group uses the group's schedule and all members' logs. Moved slots are parked at NULL inside the transaction first so a shift can't trip the instant index mid-update; a real collision is `409 dose_time_conflict`. Web: `EditDoseSheet` from Today's logged rows (Edit) and Log-tab dose rows (tap).
- **Visibility (WHO-226):** new events/meds default **`private`**. List/glance/overlays use `health*VisibleWhere`: household \| **subject (`memberId`)** \| creator \| explicit shares. **No admin override.** Household is explicit opt-in via UI.
- **Segment ACL (WHO-229):** `health_member_acl` — per grantee `none|read|write` for `events` / `medications` / `doses` / `reports`. Subject or admin configures via **`GET/PUT /api/health/acl/:subjectMemberId`**. **`GET /api/health/capabilities`** for UI gating. Doses `write` ⇒ medications `read`. Writes use segment ACL (or subject/admin/`canManageMemberHealth`). Per-record shares remain **read-only**, and so does **household visibility**: PATCH/DELETE on events, meds, and med groups all require creator or `hasHealthSegmentAccess(…, "write")`, and the `canEdit` flags mirror that (WHO-339; before, household visibility let any member PATCH). Reports use `health*ReportsVisibleWhere` (also reports ACL).
- **Sharing UI (WHO-230):** `/health/sharing` — People access (presets + sticky save), Shared with me, I've shared (edit per-record sharees). `/health` **Sharing** links here. Server pages use `sessionMemberId` / `sessionRole` (`apps/web/src/lib/session.ts`) — `/auth/session` nests `memberId`/`role` under `user`, not top-level (WHO-316).
- **Pause / soft delete (WHO-338):** `DELETE /medications/:id` sets `health_medications.deleted_at`, forces `enabled = false`, and drops group memberships; dose logs stay (history and `/dose-logs` still resolve the name). Because deleted ⇒ disabled, every `enabled = true` path (glance, overlays, reminder scan, group "take all") excludes deleted meds with no extra filter; list and write routes filter `deleted_at IS NULL` explicitly. **Don't** put the deleted filter in `healthMedicationVisibleWhere`: dose-history reads share it. Pausing (`enabled` flip) is recorded in `health_medication_pauses` (`recordMedicationEnabledChange`); adherence drops expected doses inside pauses and after `deleted_at` (`excludeInactiveInstants`). Paused meds stay in their groups but drop out of the group's reminder and "take all".
- **Today tab (WHO-344):** everything is scoped to the active member pill; no API change (it reads the `events` and `glance.loggedToday` the page already loads). **Logged today** buckets doses with `groupLoggedDosesBySlot` (`health-helpers.ts`): earliest `scheduled_at` first, a lone dose keeps its "for 8:00 AM" subtitle instead of a header, and as-needed doses (`scheduled_at` null, PRN/OTC) land in a trailing "As needed" bucket ordered by `logged_at`. **Events** is a separate section under the doses: `eventsOnDayForMember` keeps that member's events on the household-timezone day (`startDate` wins, else `startedAt` bucketed in the household zone, so 10:30 PM New York is today, not tomorrow-UTC), oldest first, and drops `type: medication` because those mirror dose logs. **Log for {member}** (Vitals/Exercise/Pain/Meal) shows only with `events: write` on that member and, for someone else, after **Managing {name}**; the four `Log*Sheet`s take `initialMemberId` (preselect) plus `lockMember` (disables the Member select so the confirmation can't be bypassed). The Log tab keeps only the type-filter chips and **Add event**. Tests: `health-helpers.test.ts`.
- **Encryption:** PHI-like fields encrypted at rest via `health-crypto.ts` + `ENCRYPTION_KEY`; production requires key when `health` ∈ `MODULES_ENABLED`.
- **Calendar overlays:** health events + med doses (`buildMedicationDoseOverlays`): **groups preferred** over member meds for claimed times / interval membership; hide already-logged doses; keep past untaken doses. Interval meds included. Glance calendar tile drops `health_med` (health tile owns doses) and past timed events; dashboard agenda drops past timed events only.
- **Scheduled health checks vs medications (WHO-379–395):** full reference in `docs/HEALTH_CHECKS.md`. Shared with medications: the groups/claiming idea, the 5-minute scan with per-household fan-out, push action buttons with HMAC tokens, the event-type ACL, pause/soft delete. Different: a check does not create an event, it **links** an existing `health_events` row (BP, weight and so on) to a slot, so a reading is entered the normal way and the slot is derived. `recordCheck` (`apps/api/src/lib/health-check-logging.ts`) is the **only writer** of `health_check_logs` (unique on `(check_id, scheduled_at)`; the DB decides races). A slot is answered by a log row **or** an unlinked reading of the right type inside the 30 minute tolerance; **a reading logged from the check always counts**, however early or late. **One event answers at most one slot of a given check** (`event_already_used`), but one event may answer different checks (BP and weight in one vitals entry). A slot that is answered never gets a reminder, and a stale Skip button never overwrites an answer. **ACL:** no new segment; checks use `events` (`read` sees, `write` logs and sets up), reminders go to eligible users: the person and `events: write` grantees who have `pushHealthRemindersEnabled` on.
- **Health check reminders (WHO-386/387/388):** worker `health.check.reminder.scan` (5m tick) fans out one `health.check.reminder.household` job per household (`household-scan-fanout.ts`, WHO-404 for the other scans); recipients = person + `events: write` grantees; per-device time zone; a slot already answered (log row or matching reading) gets no reminder; one overdue nudge at +30 min (dedupe offset -30). Groups (`health-check-group-reminders.ts`) send one "Morning: BP, Pain" reminder for the members still waiting and claim a scheduled member's slot per matching instant (not per clock time); an interval group takes over an *interval* check's reminders entirely (on the days the group runs) and never suppresses a scheduled check's own reminders. Push buttons **Log now** (opens `/health?check=&scheduledAt=`) and **Skip**: HMAC token (`mintHealthCheckPushActionToken`, skip only, distinct claims from medication tokens) in the push `data`, never in a URL, posted by `sw.js` to `POST /api/health/checks/push-action` (registered before requireAuth in `household-health.ts`, runs in its own household context, rechecks `events: write`, and **never overwrites an answered slot**: stale buttons are common). Group reminders have no buttons (deep link `/health?checkGroup=` only). Gotcha: `packages/crypto` resolves from `dist`, so run `npm run build` there before typechecking `apps/api`.
- **Medication supply, pill organizers and pharmacies (WHO-405 to WHO-440):** full reference in `docs/MEDICATION_SUPPLY.md`. Supply is a **user-confirmed estimate, never live inventory**: the person enters days kept *outside* the organizers, the server adds the unbroken organizer days from today (`runsOutOn` = first date without supply; a gap needs `confirmedTotalDays`), refill deadline = `runsOutOn - lead` (medication, else person, else 7 days). Estimates are append-only revisions (`health_medication_supply_revisions`) on a row with `revision`/`version`/`lastWriteKey`; resumed-after-pause estimates must be confirmed and send no reminders until then. Refill workflow Needs refill, **Requested**, **Received**. Organizers: one plan per person, up to 8 compartments, **dose time to compartment** map, quantities in quarters (the dosage text is never used as a count), computed appointments (rows only once something is said; moved, skipped, missed, resolved, done by a finished session), and **filling sessions** (encrypted snapshot + hash, `review_required` gate, idempotent fills with the session `version`, undo restores the prior estimate only if unchanged, finish and stop create **no dose logs**). A medication can be **skipped** for one session (`health_organizer_session_skips`: `out_of_stock` zeroes the outside days, `left_out` leaves supply alone; never coverage, and `GET .../defaults` returns `catchUp` for out-of-stock days still needed) or **kept out** for good (`health_medications.organizer_excluded`, not guided, raises no setup problem). **Pills:** a medication with a fixed dose (`countsPills`: scheduled pill with a quantity for every time) can give `outsidePills` instead of days; `quartersToDays` converts on input by walking the real schedule from the day after the organizers run out, whole days only, and `runsOutOn` stays in days. An interval pill of a day or longer with `interval_dose_quarters` set counts too, as whole doses times the interval from today (never reads dose logs, so it can run one interval short). The count is kept in quarters (`outside_quarters`, migration 0107; days clear it), and a dry-run fill with no amount answers the last count less what that fill uses, which the screen starts from. Tables `health_pharmacies`, `health_medication_supply*`, `health_organizer_*`, `health_medication_dose_quantities`, `health_supply_*_reminder_sent` (migrations 0087 to 0091, plus 0106 for `health_organizer_session_skips` and 0107 for the pill count). **Calendar/overlay (WHO-430/431):** `health_supply` all-day chips (fill appointments still to do, refill deadlines) in `buildSupplyOverlays`, following the existing medication overlay setting and filter, attendees = the person + plan caregivers who may see it; the dashboard glance gains `refillsDue`; deep links `/health?fill=&appointment=&member=` and `/health?supply=`. **Reports:** none for supply or appointments yet. **Reminders (WHO-432/433):** `health.supply.reminder.scan` (5m) fans out `health.supply.reminder.household`; fill at the plan's time, refill at 9:00 household time, one nudge two days before run-out for a requested refill; recipients = plan caregivers (the person if no plan), access rechecked at send time, inbox for all and push where `pushHealthRemindersEnabled`; each reminder is **claimed before sending** in a table with a unique index. **RLS (WHO-434):** only `health_organizer_plans` and `health_medication_supply` keep `worker_scan` (the tick); every other table is household-only. Gotchas: the tenant middleware wraps a request in one transaction, so a 409 after a write does not roll it back (use `ON CONFLICT DO NOTHING` + re-select); `packages/db` and `packages/calendar-sync` resolve from `dist` when typechecking the API/worker.
- **Reminders (WHO-233/235/238):** worker `health.med.reminder.scan` (5m) notifies **subject + ACL `doses: write` grantees** (`pushHealthRemindersEnabled`); fire times use **per-push-subscription timezone** (device `Intl` on subscribe) with household TZ fallback. Push includes **Taken/Skip** actions + signed token when `ENCRYPTION_KEY`/`SESSION_SECRET` present (token bound to recipient); Chromium/Android SW posts `push-action`; **iOS PWA has no notification action buttons** — body tap opens deep link that auto-logs once. Caregiver copy prefixes subject label (`Alex — Time to take <med> at <time>`). In-app Alerts once per user+med/date/time/offset tag. `health_med_reminder_sent.user_id` dedupes inbox-only across recipients (`0052`).
- **Reports (WHO-225/242/244/301/306/393):** hub health kinds — **Check adherence** (`check-adherence`: due/done/skipped/missed per check, from the check's creation day) and **Blood pressure** (`blood-pressure`: per-person summary, time-of-day buckets, readings; both take a person filter and a range capped at 366 days, 400 beyond that), **Events** (`overview`), **Today's doses** (`medications-today`), **Dose history** (`medications`), **Medication list** (`medication-list` — name/dosage/schedule/instructions), **Exercise** (`exercise` — weekly volume trend + by-activity minutes breakdown), **Pain** (`pain` — body-region frequency via `BodyPainMap` in `disabled` read-only mode, colored by log count not severity, + per-region severity-over-time trend), **Nutrition** (`nutrition` — daily calories trend + daily protein/carbs/fat breakdown). Event + dose rows show household-TZ **date and time**. Overview no longer dumps med logs. Print: hide chrome/filters/sidebar; tables + `@page`; Export print waits for HTML load. `HEALTH_EVENT_TYPE_LABELS`/`PAIN_BODY_REGION_LABELS` (api) and the frontend's equivalents are hand-duplicated (no shared constants package between `apps/api`/`apps/web`) — same convention as `VITALS_METRIC_LABELS`.
- **Vitals (2026-08-25):** `health_events.type` gains `"vitals"`; readings live in `health_vitals_readings` (`event_id` FK, `metric` enum — weight/height/BP systolic+diastolic/heart rate/temperature/blood oxygen/blood glucose/respiratory rate/other, `value` encrypted text, `unit` plain text) — one row per numeric reading, several per vitals check-in event. `POST`/`PATCH /events` accept `readings: [{metric, value, unit}]`; `enrichHealthEvents` attaches decrypted `readings[]` to vitals-type events (list + detail). RLS: no direct `household_id`, EXISTS-joins through `health_events` (same pattern as `health_medication_logs`) — `system_bootstrap` does **not** cover this table (only households/household_members/household_subscriptions do), so `withHouseholdContext`/`withWorkerScanContext` are the only valid paths, not `withSystemContext`. Report: `buildHealthReports` returns `vitalsTrend` — per-metric time series from events in the report's date/member/visibility filter; UI section in `HealthOverviewReportBody.tsx` ("Vitals trend").
- DB: `0035_health_module`, `0036_health_event_duration`, **`0048_health_private_default`**, **`0049_health_member_acl`**, **`0050_push_subscription_timezone`**, **`0051_med_schedule_interval`**, **`0052_health_med_reminder_sent_user`**, **`0057_health_vitals_type`**, **`0058_health_vitals_readings`**, **`0061_health_medication_groups`**, **`0062_health_medication_group_members`**, **`0065_health_dose_log_unique`** (dedupe + partial unique index — WHO-280), **`0067_health_exercise_pain`** (WHO-297), **`0068_health_food_intake`** (WHO-304), **`0072_med_schedule_otc`** (WHO-319 — `otc` as-needed kind, same logging path as PRN).
- UI: `/health` — visibility defaults to Private + `NoteSharePicker`; **Today** defaults to **me** with member pills; caregivers must tap **Managing {name}** before dose actions on another member; scheduled doses scoped to the active member with colored left border (WHO-318); **Taken all** on time slots with 2+ loggable doses; **interval** schedule kind; **OTC (as needed)** schedule kind on medication sheets (WHO-319) — logs like PRN (`scheduled_at` null), appears in the Today **Log an as-needed med** quick-log (`prnMedications` glance list includes `prn` + `otc`); Events tab renamed **Log** (WHO-300), rows show date/time (WHO-240), **type filter chips** replace the WHO-294 dropdown and only render chips for types with at least one logged event (no 9-chip wall for a household that's only ever logged two); dashboard glance dose links open **Today Taken** via `?take=&scheduledAt=` (WHO-239; `?medication=` still opens edit); **Medications tab is `MedicationManagerClient`** (groups, day timeline, schedule editor — WHO-302); the old standalone `/health/medications` page is now a bare redirect to `/health`, kept only so existing links/bookmarks still land somewhere; `?medication=` deep link opens that med's edit sheet inside the manager, switching to its owning member first; **Trends tab** (`HealthTrendsTab.tsx`, WHO-303/306) — vitals/exercise/pain/nutrition charts inline via the same `GET /api/health/reports`, no export chrome/event history/adherence (those stay in Reports); chart+table sections (`VitalsTrendSection`, `ExerciseWeeklyVolumeSection`, `ExerciseByActivitySection`, `PainByRegionSection`, `PainSeverityTrendSection`, `NutritionCaloriesSection`, `NutritionMacrosSection`) live in `components/health/HealthTrendCharts.tsx`, shared between the Trends tab and `HealthOverviewReportBody.tsx`'s Events/Exercise/Pain/Nutrition report kinds — one implementation, two surfaces; `/health/sharing` for ACL + share lists; `/health/reports` + hub kinds Events / Today's doses / Dose history / Medication list / Exercise / Pain / Nutrition (WHO-244/301/306).
- **Exercise & pain (WHO-297–299):** `health_events.type` gains `"exercise"`/`"pain"`; `health_exercise_details` (activity/duration/intensity/distance/sets/reps/calories, `external_source`/`external_id` reserved for a future Apple Health/Google Fit import — unused) and `health_pain_body_region` enum + `health_pain_logs` (region/severity 1–10/quality tags, multiple rows per event) follow the vitals readings pattern exactly — same encrypt/ACL/report plumbing, no new mechanism. `BodyPainMap.tsx` — tappable front/back SVG body diagram, one severity picker per tap; **WHO-312 (migration `0070`):** front chest is split into `left_chest`/`right_chest` and the back view has a `spine` strip drawn over upper/lower back — legacy `chest` stays in the `health_pain_body_region` enum (Postgres can't drop enum values) but isn't selectable or drawn, and existing rows keep the "Chest" label in lists/tables; region lists live in the DB enum, `health-reports.ts` `PAIN_BODY_REGION_LABELS`, and web `health-types.ts` (`health-pain-regions.test.ts` checks DB↔API parity). Dedicated **Exercise** / **Pain** quick-log buttons on Today alongside **Vitals** (WHO-344; they lived on the Log tab before); both types also fully editable via the generic **Add event** sheet for backdating.
- **Nutrition (WHO-304/305/306) — Phase 3 complete:** `health_events.type` gains `"food_intake"`; `health_food_log_entries` (food_name/quantity/unit/calories/protein_g/carbs_g/fat_g, `source` reserved for a future food-database lookup — manual entry only for v1) follows the same event + typed detail rows pattern, several rows per meal event; `replaceFoodLogEntries` encrypts before touching the DB and runs delete+insert in one `db.transaction()` (a CodeRabbit-caught data-loss race — the vitals/exercise/pain equivalents have the same unguarded delete-then-insert shape and are a known follow-up, not yet fixed). `apps/api/src/lib/health-serialize.ts`: `serializeHealthFoodLogEntry`/`loadFoodLogEntriesForEvents`/`replaceFoodLogEntries`; `enrichHealthEvents` attaches `foodLogEntries`; `POST`/`PATCH /api/health/events` accept and persist them (a food_intake save with zero food items is rejected in both `LogMealSheet` and the generic `HealthEventSheet` — the vitals/pain equivalents in the generic sheet don't have this guard yet, known follow-up). **Log UI:** dedicated **Meal** quick-log button on Today (`LogMealSheet.tsx`, mirrors `LogVitalsSheet.tsx`'s multi-row pattern — `FoodLogEntriesEditor.tsx` for the repeatable food-item rows) alongside Vitals/Exercise/Pain (WHO-344 moved all four off the Log tab); `food_intake` events also fully editable/backdatable via the generic **Add event** sheet (same `FoodLogEntriesEditor` reused there). Fresh sheets start with one blank row rather than zero, unlike pain's empty-until-tapped body map. `food_intake` → "Meal" in `HEALTH_EVENT_TYPE_LABELS`/`EVENT_TYPES`/`HEALTH_REPORT_EVENT_TYPES`. **Report adapter:** `nutritionTrend` (per-day calories/protein_g/carbs_g/fat_g/entryCount totals, `health-reports.ts`) → `healthNutritionToCanonical` report kind + `NutritionCaloriesSection`/`NutritionMacrosSection` in `HealthTrendCharts.tsx`, same shared-chart-section architecture as vitals/exercise/pain — surfaces in both the Reports "Nutrition" kind and the `/health` Trends tab.
- **Multi-day interval meds:** `everyMinutes >= 24*60` (e.g. once every 7 days) uses global last-taken + interval in `med-interval-schedule.ts` — does **not** reset each local morning (was showing the start time every day).
- **Interval validation limits:** interval schedules now allow `everyMinutes` up to `365*24*60` (one year). In `max_doses` mode, parse now rejects stored values outside `1..24` (returns `null`) instead of silently clamping. API medication/calendar glance and dose-edit interval clock lookbacks now widen past 60 days when interval schedules require it.
- **MyAllyFile med sync (WHO-356/357/359/363, ADR 006):** one-way Domi Ops → MyAllyFile; `docs/MYALLYFILE_SYNC.md` has the operator notes. API `/api/health/myallyfile` (`health-myallyfile.ts`): link with a pasted `XXXX-XXXX` code (`exchangeLinkCode`), PATCH toggles, `POST …/sync` ("Sync now", also the way out of `entitlement_required`/`error`), DELETE unlinks and calls `revokeLink`. All need `medications: write` on the member. Tables `health_myallyfile_links` (encrypted token, status, include_prn/otc/paused, and the **sync outbox on the row**: `sync_requested_at`/`next_attempt_at`/`attempts`), migration `0083`; **`0084` (WHO-364)** drops the per-med opt-in table, so a link syncs all of the member's non-deleted meds (PRN/OTC on by default). Med PATCH/DELETE call `markMyallyfileSyncNeeded` (never throws). Worker job `myallyfile.sync.scan` (30s, cross-tenant scan) in `packages/calendar-sync/src/myallyfile-sync.ts`: 15s debounce, full-snapshot push, skip if the snapshot hash is unchanged, backoff on 5xx, `entitlement_required`/`revoked`/`error` stop retrying. Enabled when `isHostedDeployment` or `MYALLYFILE_API_BASE` is set (`myallyfileApiBase`). UI: `MyAllyFileSettings.tsx` card on `/settings` (admins) and `/profile` (members), one row per person the viewer has `medications: write` on.
- Docs: `docs/SECURITY_REVIEW.md` health ACL (no admin override); `/privacy` health note.

### Goals module

- API: `/api/goals` (`goals.ts`, `requireHouseholdModule(..., "goals")`) — goals CRUD, **`PATCH
  .../milestones`** (full ordered-array replace of not-yet-achieved milestones; achieved
  milestones are immutable — server enforces ascending thresholds), **`POST .../progress`** /
  **`DELETE .../progress/:eventId`** (manual amount+note log/undo), **`POST
  .../milestones/:id/claim`**, **`GET/PATCH /redemptions`** (owner/admin approve|deny), **`GET/
  POST/PATCH/DELETE /rewards`** (owner/admin catalog write; archive instead of delete once a
  reward has redemption history), `GET /glance`.
- **Model:** a goal has ordered milestones (threshold/title/optional reward) — the last milestone
  is the goal's completion, no separate target field. `goal_progress_events.sourceType` is an
  enum already covering `chores`/`health`/`school` for WHO-323/324/325, plus a reserved
  `sourceEventType` text column for the health phase — only `manual` is wired up this phase.
  Milestone `achievedAt` / goal `completedAt` are a ratchet (never unset by a later correction).
  Progress is recomputed live from `goal_progress_events` by `recomputeGoalProgress` on every
  read/write — no denormalized running total, no hooks into chores/health/school's write paths.
- **Visibility:** reuses `note_visibility` (`household`/`private`) — unlike health, **owner/admin
  do get an override** on private goals (they must be able to see/approve a kid's private goal).
- DB: migration `0073_goals_rewards` — `goals`, `goal_milestones` (unique `(goal_id,
  sort_order)`), `goal_progress_events`, `goal_rewards`, `goal_reward_redemptions` (unique
  `milestone_id` — one claim per milestone).
- UI: `/goals` — Goals / Rewards / Approvals tabs (`GoalsPageClient.tsx`, same tab-bar pattern as
  Health); milestone editor is an in-memory ordered array (`goals/MilestoneListEditor.tsx`,
  modeled on `MedTimesEditor`) submitted as one array, not per-row API calls. Dashboard glance
  tile (`buildGoalsTile` in `TodayGlance.tsx`).
- **Not built this phase:** pooled/multi-contributor goals, push notification on milestone-cross
  or redemption-decided, points/karma integration, chores/health/school auto-progress (WHO-323/
  324/325) — natural follow-ups, not started.

### Calendar sync module

- **Queued destination safety:** worker create/update pushes lock the event in the
  household transaction and require its current calendar to match the enabled
  queued Google mapping. Superseded outbox rows are discarded, so moving an event
  cannot send its newer contents through an old calendar's queued export.
- A pending create intent whose event already has a Google ID becomes an update:
  another save may have queued it while the first export was in flight. Completed
  duplicate creates remain no-ops.

- **First Google push on save:** `planEventGooglePush` queues `create` when an
  explicitly saved non-recurring local event has no Google ID and its destination
  is linked to the viewer's bidirectional connection. This covers events created
  before linking/enabling sync and moved local events. It queues `update` for
  already-exported content/schedule edits. Saving does not bulk-export history.
- **Sync feedback:** the button confirmation is "Sync requested"; actual job state
  comes from `GET /api/calendar/sync/status`. The old persistent "Sync queued"
  confirmation could remain after a successful run. Inspect `run.status`, mode,
  mapping and event Google ID before diagnosing a stalled worker. "Sync now" pulls
  Google data and drains existing outbox work in bidirectional mode; it does not
  enqueue every unexported local event.

- **Bidirectional edit policy:** a Domi-created event keeps `source: local` after
  its first Google push. Once it has a `googleEventId`, edits use the same
  connection-owner and bidirectional-mode checks as imported events; do not reject
  it solely by source. Local regression coverage includes this lifecycle.
- **Google deletion sync (pending live rehearsal):** DELETE now queues durable
  cleanup for owned bidirectional calendars. Provider responses are synthetic in
  local/CI tests; rehearse the live round-trip before claiming deletion sync in
  the OAuth video. Reconnecting Calendar also resets its mode to
  `GOOGLE_CALENDAR_DEFAULT_SYNC_MODE`.

- Google OAuth connect discovers linked sources (`sync_enabled` false until import wizard commit).
- Google sync upserts by `google_event_id` **per household** (cross-lane match for HomeHub-imported events); fuzzy match when import row lacks `google_event_id`; post-sync dedupe + partial unique index `0012`.
- `POST /api/calendar/dedupe` and Google sheet **Remove duplicates** for one-off cleanup.
- **Calendar hierarchy:** `calendars` â†’ **`event_categories`** (scoped by `calendar_id`, unique `(calendar_id, key)`) â†’ `calendar_events.category_key`. Default category **`general`** per calendar (`is_default`); `GET /event-categories` backfills missing defaults. Import/sync assign new Google events there until recategorized. Event **color from category** (`event.color` null when categorized). Manage categories in Calendar settings (per calendar). Import wizard: calendar name + color only (no Google category mapping). **`@domi-ops/calendar-sync` must be built** (`npm run build -w @domi-ops/calendar-sync`); worker loads `dist/`.
- **Local event CRUD:** `POST/PATCH/DELETE /api/calendar/events`; GET date-range overlap + enriched DTO; `POST .../duplicate`; event-categories CRUD; PATCH enforces `calendar-event-policy`, optional `recurringScope`, enqueues Google push when `pushable`.
- **Lanes API:** `GET/POST/PATCH /api/calendar/calendars`, `GET /api/calendar/members`, `PATCH .../shares`, `POST /api/calendar/recurring/materialize`.
- **School open work (WHO-335):** `GET /school/assignments?filter=due|overdue` and `/school/glance` both use `listOpenWork` (`apps/api/src/lib/school-open-work.ts`). It works per active student enrollment with `gradebookCell` rules: turned-in or graded work is never overdue, `closed` assignments drop off both lists, and a class with no students never has overdue work. Rows carry `students` (who still owes it) and `canClose`. `POST /school/assignments/close { ids }` bulk-closes, skipping classes the caller can't manage. Closing doesn't block late turn-ins (submit doesn't check visibility). **Excused** (migration `0078`): `submission_status` value `excused`, set with `POST /school/assignments/:id/excuse { studentMemberId, excused }` (graders only; 409 if already turned in). `gradebookCell` returns status `excused` (not missing, not overdue, no score), so it drops out of open work, the missing digest, averages, and reminder scans; the first-submission material freeze ignores it.
- **Web bundle (WHO-335):** the `ui` barrel exports `next/dynamic` wrappers for TipTap (`RichTextEditor` → `RichTextEditorImpl`, `MarkdownEditor`'s rich tab) and react-markdown (`MarkdownContentLazy`); `SentryClientInit` imports `@sentry/nextjs` on demand (`captureBrowserException` for error boundaries). Don't add static imports of heavy libraries to anything the barrel re-exports — every page imports the barrel. Measure with `.next/server/app/<route>/page_client-reference-manifest.js` (Turbopack builds don't print sizes).
- **Recurring:** `materializeRecurringForHousehold` (DAILY/WEEKLY/MONTHLY/YEARLY + INTERVAL, UNTIL, COUNT); job `recurring.materialize`. Occurrences come from pure `occurrenceDates()` in `packages/calendar-sync/src/recurring.ts`, anchored on the series start so interval phase and COUNT survive resumed runs; a monthly 31st / yearly Feb 29 skips months or years that lack the day (RFC 5545). **`recurring_rules.end_date` is the series end** (HomeHub imports + `until`), never the event's own end — each occurrence's span comes from `duration_days` (migration `0076`). Rules also carry `time_zone`, `location`, `attendee_member_ids` onto every occurrence.
- **Event location + attendees (WHO-330):** `calendar_events.location` (maps to Google `location` both ways) and `attendee_member_ids uuid[]` (household members the event is for; Domi Ops-only, not pushed). The calendar toolbar filters by member (`filterEventsByAttendee`, client-side); the agenda shows attendees and location. `PATCH /events/:id` whitelists columns (`pickEventPatch`), and PATCH, DELETE, and duplicate require `canWriteCalendar` on the event's calendar (plus the target on a move).
- **Google push (bidirectional):** `packages/calendar-sync/src/push.ts` â€” outbox drain on `google.calendar.push` and after full sync.
- UI: `/calendar` + import wizard + toolbar **Calendar settings** sheet (accordion: Google / **Calendars** publicÂ·privateÂ·shared / categories); event sheet **rich HTML description** (TipTap + DOMPurify); `GET /calendars` includes `shareCount`.

### Import tooling

- CLI `npm run import:homehub` with `--dry-run`, `--strict`, optional `--config` (defaults to `config.yml` beside `--sqlite`).
- **HomeHub `config.yml` required** for live import â€” member roster, claim emails (`auth.display_names`, `allowed_emails`), admin roles (`admin_emails`), school students; migration `0018` adds `users.import_claim_email`.
- Mappers: **notices**, **todo_item** (+ chore), **`note`** â†’ `notes` (content, title from optional SQLite column or first content line, creator display name, `timestamp` â†’ `created_at`; optional `tags`/`visibility` when SQLite has them; default household visibility), **personal_calendar**, **unified household members** (`home_status` + config-only stubs e.g. Riley), school artifacts, **`file` â†’ `drive_objects`** under `/Imports` folder (preserves `imports/{householdId}/files/…` S3 keys; idempotent `import_records`), full school LMS rows; **`reminder`** events optionally import per-event push offsets when SQLite has `notify_minutes`, `reminder_minutes`, `alert_minutes`, or `minutes_before`.
- Bulk `import_records` index for fast re-import; progress on stderr; `closeDb()` on CLI exit.
- `docs/IMPORT_REPORT.example.json` regression baseline (fixture dry-run).
- Real droplet `app.db` gate: operator copies DB + `config.yml` per `docs/HOMEHUB_IMPORT.md` (not automated in CI). **Local dogfood import verified** on `data/app.db`.

### Ops

- Prod compose + **`import` service** (`Dockerfile.import`, profile `tools`).
- **Staging compose override** (`docker-compose.staging.yml`) â€” separate Postgres volume, port 5433 / web 3002.
- **`scripts/smoke-cutover.sh`** â€” health, optional import dry-run, OAuth reachability.
- Prod compose + **`docker-compose.proxy-external.yml`** — full stack (Postgres, Redis, MinIO, api, worker, web); optional overlay joins Caddy/HomeHub network.
- **Dev MinIO:** `scripts/ensure-minio.mjs` creates S3 bucket after `dev:reset`; API boot calls `ensureS3Bucket` (`apps/api/src/lib/s3.ts`).
- **Single-tenant auth:** `packages/auth/src/single-tenant.ts` â€” second login joins canonical household; repairs orphan shadow households.
- **BullMQ 6 job schedulers (queue.ts):** the 7 repeating scans (`ensureCalendarReminderScheduler` and siblings, `packages/calendar-sync/src/queue.ts`) use `Queue.upsertJobScheduler(schedulerId, repeatOpts, jobTemplate)`, not the old `Queue.add(name, data, {repeat, jobId})` — v6 removed `repeat`/`jobId` from `JobsOptions` entirely. Job schedulers are idempotent create-or-update, so each `ensureXScheduler` is still safe to call on every worker boot. **One-time per environment**: old repeatable-job records from any pre-v6 worker boot are NOT migrated or removed automatically — v6 keeps firing them (they show up in `getJobSchedulers()` under an auto-generated hash key, alongside the new human-readable-keyed ones), which doubles every reminder scan until cleaned up. Run `REDIS_URL=<...> node packages/calendar-sync/scripts/remove-legacy-repeatable-jobs.mjs` once against local dev / dogfood / hosted after this ships.
- **Drive storage accounting (WHO-332):** `households.storage_used_bytes` is maintained as the sum of `drive_objects.byte_size` (uploads add, deletes subtract, report saves add). The HomeHub files mapper used to insert imported files with `byte_size 0` / `application/octet-stream` and never counted them, so an imported household showed "0 B used". The mapper now records the real size and content type. **One-time on any install that imported HomeHub files before this (dogfood):** `DATABASE_URL=<...> S3_ENDPOINT=… S3_ACCESS_KEY=… S3_SECRET_KEY=… [S3_BUCKET=…] node packages/import-homehub/scripts/backfill-file-sizes.mjs [--dry-run]`. It HEADs each zero-byte file in S3, fixes size/type, and recomputes every household's counter. Safe to re-run. In the api container: `docker compose run --rm --no-deps --entrypoint node api packages/import-homehub/scripts/backfill-file-sizes.mjs`.

## Broken, stubbed, or incomplete

### WHO-192 rename — operator notes (existing deployments)

- **GHCR:** pull `ghcr.io/mwhobrey/domi-ops-*` (old `whome-*` tags retired). Set `DOMI_OPS_IMAGE_TAG` (replaces `WHO_IMAGE_TAG`).
- **Postgres/MinIO defaults:** dev compose uses `domi_ops` user/db and `domi-ops` S3 bucket; existing prod `.env` can keep legacy `POSTGRES_USER=whome` until you migrate data.
- **Import marker:** `import_records` rows with `source_table=whome` still resolve; new imports write `domi-ops`.
- **Browser:** `localStorage` / `sessionStorage` keys prefixed `domi-ops:` (calendar filters, onboarding dismiss, etc.) — users re-set prefs once.
- **GitHub repo:** `mwhobrey/domi-ops` — **public**, MIT, default branch `main` (renamed from `whome`, WHO-192; OSS flip WHO-174 done). PR workflow, `03_RULES_AND_STANDARDS.md`.

- **Drive module (M1–M5 v1 shipped):** schema + API + web UI + private sharing + role permissions + cross-module linking + HomeHub import — migrations `0028_drive`, `0029_drive_permissions`; **`/drive`** ListPage; **`DriveObjectPicker`** / **`DriveAttachmentChips`**; Notes/Notices/School `drive_references` integration; **`drive_permissions_json`** in settings (default member=write, child=read); HomeHub `file` → Drive `/Imports`. **Phase 2 (WHO-121–125 shipped):** folder tree UI, quota enforcement + settings meter, public share links (`/s/:token`), dashboard glance, **Notes markdown embeds** `[[drive:uuid|label]]` (inline chips/images via `MarkdownContent` + `driveEmbeds` on notes API including `contentType`; image files render inline via authenticated proxy; missing → "File removed"; resolve `GET /api/core/drive/objects/resolve`; edit sheet **Insert embed** + Preview tab). **WHO-126:** drag-drop upload, folder-target indicator, drag-to-folder move + edit sheet folder picker; **folder parent nav** + full-screen drop (no double-upload); **API upload proxy** (`PUT /api/core/upload`). **WHO-128/129/130 fixes:** embed preprocessing always runs when content contains `[[drive:…]]`; `prepareMarkdownSourceForRender` unwraps Rich-editor inline-code shields (and TipTap escapes) before preprocess; `MarkdownContent` `urlTransform` allows `domi-ops-drive://` + `domi-ops-drive-missing://` (react-markdown v10 strips custom protocols by default); Rich editor shields embeds in inline code + `shouldAutoLink` skips `drive:`; edit sheet merges API `driveEmbeds` + resolve preview + `key={note.id}` remount. **WHO-131:** `DriveObjectPicker` folder breadcrumb + `folderId` list (matches `/drive`); API `parseDriveEmbedIds` uses same unshield prep as web; gif/image detection uses embed label before resolve; plain-text TipTap `\\[\\[drive:…\\]\\]` unwrapped; `DriveEmbedImage` loads via credentialed `fetch` → blob URL. **WHO-132:** `[[` autocomplete popover portals into edit sheet dialog; drag attachment chips into editor inserts embed syntax for inline image preview. Spike: `docs/SHARED_RESOURCES_SPIKE.md`.

| Area | Evidence | Impact |
|------|----------|--------|
| Recurring (advanced) | DAILY/WEEKLY/MONTHLY/YEARLY + interval/until/count materialize + HomeHub `recurring_reminder` import; single BYDAY | Multi-day BYDAY, BYSETPOS ("2nd Tuesday"), editing a series' rule after creation |
| Hosted multi-tenant | WHO-195–198, WHO-178 shipped; live on the beta | RLS + tenant context + entitlements + hosted compose/seed + leak tests (`npm run test:hosted`) |
| Hosted billing | Stripe checkout **live** on the beta (production keys, `NEXT_PUBLIC_HOSTED_CHECKOUT_ENABLED=true`); webhook provisions household + subscription; `/setup?session_id=` wizard; `/auth/sign-up/*` hard-blocked on hosted (WHO-248); Google-first onboarding wired (WHO-277/278/279); checkout identity + duplicate-household dedup (WHO-285) | `past_due` / `canceled` gating is still UI-only — module entitlements driven by the `modules_entitled` ceiling (WHO-186); `/pricing?checkout=finish` still shows a cold plan grid instead of a resume prompt (WHO-285 follow-up) |
| Legal (WHO-182) | Live on www + app (`packages/marketing-ui`) | MikeWhob Labs LLC; `privacy@mikewhob.com` and `legal@mikewhob.com` |
| `test:hosted` CI | `test-hosted` job in `.github/workflows/ci.yml` (WHO-249) | Required check on `main`; needs a live Postgres, so it self-skips in the plain `build` job |
| `/api/core/files` legacy route | superseded by Drive | Use `/api/core/drive/*`; import blobs still under `imports/` until WHO-120 |
| **Production cutover on droplet** | **Live** at `https://whome.whobrey.me` (GHCR images, Caddy → `domi-ops-web`); HomeHub parallel on `home.whobrey.me` | Full import soak + HomeHub retirement still operator-run (not the default queue) |
| Real `app.db` import counts | validated on **extended fixture** + **local dogfood `data/app.db`** | Droplet staging/prod import still operator-run |

## Immediate next steps

Private beta is live and taking a real invited tester through checkout → onboarding. Watch for feedback, then:

1. WHO-186 — enforce subscription status (`past_due` / `canceled`) on module entitlements, not just UI messaging.
2. Public hosted opening — open signup, marketing announcement, community channels, post-launch support runbook ([07_LAUNCH.md](./07_LAUNCH.md) M6).

Optional leftover (not the default queue): HomeHub retirement on `home.whobrey.me` per `deploy/CUTOVER.md`.

## Module enablement (default)

```
MODULES_ENABLED=core,school,calendar_sync,drive,health,goals
```

In **development**, `@domi-ops/config` auto-merges any missing `KNOWN_HOUSEHOLD_MODULES` into the deploy catalog (warns once at boot) so stale local `.env` files still list new modules on `/settings`. Production uses `MODULES_ENABLED` as-is.

Drive env (see `.env.example`): `DRIVE_UPLOAD_MAX_BYTES` (default 10 MB), `DRIVE_QUOTA_ENFORCE` (default false), `DRIVE_DEFAULT_QUOTA_BYTES` (default 10 GB on bootstrap), `DRIVE_QUOTA_WARN_PERCENT` (default 90), `DRIVE_PUBLIC_SHARES_ENABLED` (default true).
