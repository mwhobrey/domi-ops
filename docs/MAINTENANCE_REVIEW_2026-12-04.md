# Maintenance review — December 4, 2026

## December 5 continuation

- Security PR #405 merged after its failed MCP job passed on the single rerun.
  Its isolated harness lockfile patches cross-spawn to 7.1.2; GitHub reports the
  three related security alerts fixed.
- Newly opened maintenance PR #406 fails typecheck because it leaves postgres.js
  4.1.1 at the root and adds 4.2.0 inside DB/import workspaces. The follow-up aligns
  the root override to ^4.2.0 and explicitly updates the lock, leaving one 4.2.0
  resolution for Drizzle and every workspace. A plain lock-only install preserved
  the stale root entry; a targeted postgres update removed it.
- The same batch retained nested Better Auth 1.7.28 lock entries despite 1.7.29
  manifest pins. Node 24 Docker installs rejected the lock; Node 22 accepted it.
  Regenerating in a clean manifest-only Node 24 environment removed the stale
  entries. A fresh Node 24 install using the API image's partial manifest layout
  passed lock validation with lifecycle scripts disabled; full image builds remain
  separate CI checks.
- Regeneration also removed BullMQ's root optional Redis peer while leaving
  workspace-local ioredis installations. Loading ioredis relative to hoisted
  BullMQ reproduced MODULE_NOT_FOUND. Declaring the existing driver at the root
  restores resolution; a CI regression check exercises that lookup and constructs
  a lazy client without opening a network connection. The legacy cleanup script
  explicitly retains RESP2 now that BullMQ resolves ioredis 6.
- The current alert count is 16 open tar advisories in the root lockfile; the
  eight-alert count below is the earlier December 4 observation. Upstream node-gyp
  and Capacitor CLI still require tar 7. No incompatible override was added.
- RevenueCat #403 still needs native and sandbox/subscriber verification. Sentry
  root causes, issue #385, scanning coverage and tracker reconciliation remain
  follow-ups from the original review. No deployment is part of this continuation.

Baseline: `733c46532172ac83a2d8b13d8392dcb6bff05e5e`, matching origin/main at review.
This review does not establish deployment or provider marketplace status.

## Sentry investigation

The live Domi Ops unresolved feed contained five issues. All detail pages showed
production events with scrubbed messages, no useful route or release, and no
readable source mapping. Counts below are issue lifetime totals, not affected
people; user collection is disabled. Relative ages were observed December 4.

| Issue | Evidence | Next step |
| --- | --- | --- |
| [DOMI-OPS-Q](https://mikewhob.sentry.io/issues/7881949494/) | Browser TypeError, 2 events, first/last seen about 18 hours earlier; deployed chunk position maps to Next.js navigation fetch | Highest priority: reproduce navigation transport failure against the deployed build. |
| [DOMI-OPS-K](https://mikewhob.sentry.io/issues/7822663754/) | Browser TypeError, 3 lifetime events; last seen about 13 days earlier; Sentry fetch wrapper over the same Next.js navigation path | Investigate alongside Q, but do not merge the issues without a demonstrated common cause. |
| [DOMI-OPS-G](https://mikewhob.sentry.io/issues/7810715480/) | TCP stream read error, 5 lifetime events; last seen about 13 days earlier | Correlate with private runtime logs and deployment/network events; the error code and owning service are absent. |
| [DOMI-OPS-P](https://mikewhob.sentry.io/issues/7860993719/) | HTTP client socket-close error, 3 events; last seen about 13 days earlier | Correlate with runtime logs; insufficient evidence to label this harmless or assign a root cause. |
| [DOMI-OPS-N](https://mikewhob.sentry.io/issues/7832156114/) | Captured console error, 1 event, about a month old; only captureconsole frame | Identify the originating operation from private logs or reproduce with a safe operation identifier. |

`packages/config/src/diagnostics.ts` deliberately discards error messages,
request URLs, arbitrary tags, contexts and frame paths. It preserves a release
if supplied, but the inspected events had none. `apps/web/next.config.ts` does not
configure Sentry build-time source-map upload. This explains the diagnostic gap;
it does not establish the cause of any exception. Do not resolve these issues or
relax content scrubbing merely to make the queue empty.

After the UI inventory, direct HTTPS retrieval of the two recorded public chunks
succeeded on both deployments. In `1kylqjgc207jr.js`, line 1 column 34750 is the
Next.js `fetchServerResponse` transport; line 2 column 37294 is its `fetch` wrapper.
In `1isq8di9pwuj9.js`, line 14 column 11350 is Sentry's instrumentation forwarding
the fetch call. These are framework transport frames, not evidence of a defective
health component. Network interruption, navigation cancellation, and server-side
transport failure remain hypotheses. No event was resolved or suppressed.

Recommended prerequisite: privacy-reviewed release/service identification,
static operation/error codes and private source mapping. Retain the tests that
exclude medical content, SQL parameters, identifiers and OAuth/invite tokens.
Do not enable session replay or payload capture for this investigation.

## Dependencies and security

- #400 (AWS S3 / Better Auth), #401 (ioredis 6.1) and #402 (SQLite types) can share
  one lockfile and validation run. Explicit `protocol: 2` preserves the previous
  Redis protocol for caches, OAuth state and BullMQ.
- The dependency audit also found minimatch 11.0.9 and websocket-driver 0.8.2
  advisories outside the open GitHub alert set. Updated lockfile resolutions are
  11.0.10 and 0.8.3 respectively.
- #403 (RevenueCat Capacitor 15) drops CocoaPods. The committed shell already uses
  Swift Package Manager, but JavaScript CI does not prove native compatibility,
  purchase/restore success or existing subscriber continuity. Keep this separate
  until native and sandbox checks pass.
- GitHub reports eight open tar alerts, seven high and one medium, in development
  dependencies. Failed Dependabot runs explicitly report `security_update_not_possible`:
  node-gyp 13.1.0 requires tar ^7.5.7 and Capacitor CLI requires ^7.5.3. Both still
  resolve tar 7.5.24. The patched tar 8 API is incompatible with node-gyp's current
  streaming extraction path. A broad override is unsafe. Follow up on compatible
  upstream releases or a separately reviewed consumer adaptation. Do not dismiss
  the alerts as fixed. The dependency is build tooling, not proof of remote
  application exploitability.

Sources: [ioredis 6 changes](https://github.com/redis/ioredis/releases/tag/v6.0.0),
[RevenueCat 15](https://github.com/RevenueCat/purchases-capacitor/releases/tag/15.0.0),
[tar 8 migration](https://github.com/isaacs/node-tar/releases/tag/v8.0.0), and
[failed updater run](https://github.com/mwhobrey/domi-ops/actions/runs/47273859042).

## Other next-pass work

1. **[Issue #385](https://github.com/mwhobrey/domi-ops/issues/385)** is confirmed in
   source: disabling calendar removes only the conflicts card, leaving agenda/month
   cards that request a disabled endpoint; DashboardMonthCalendar uses device-local
   dates and does not collapse check overlays; `/api/modules` omits goals. This
   is the highest-priority existing product bug in the open GitHub backlog.
2. **Security coverage:** repository API reports secret scanning and push protection
   disabled; code-scanning alerts API reports no analysis. These are coverage gaps,
   not a clean security result. Review enablement in a separate configuration pass.
3. **Release acceptance:** current runbook still records hosted launch acceptance,
   provider publication/acceptance and physical push checks as unfinished. Reverify
   their owning systems before treating those gates as closed; this review did not
   inspect billing, marketplace portals or production backups.
4. **Backlog:** ten open GitHub issues include the recurring-chores edit/list defect
   (#392), shopping (#393), expenses (#394), school (#396), Drive (#386), settings
   (#391), notes (#395), calendar (#388) and goals (#387). These are scoped feature
   work after the urgent maintenance and confirmed bug above, not all required for
   this dependency pass.
5. **Linear hygiene:** twelve issues remain In Progress. Urgent WHO-449 and WHO-450
   still show that state despite merged fixes #243/#244 and the published v0.8.3
   release on October 7. Reconcile tracker state with acceptance evidence rather
   than reopening old implementation work. WHO-288/289/290 (native auth, push and
   IAP) also remain high-priority Todo; verify device/provider acceptance before
   deciding whether they are unfinished or stale. Assistant integration follow-ups
   WHO-478/479/489/511/512 remain In Progress.

The latest main CI passed all required jobs. All four original dependency PRs also
passed their CI jobs individually; consolidation requires fresh combined checks.
Latest GitHub release is v0.13.0 from November 13. Release metadata alone does not
prove what either deployed environment is running.

## Local verification

- Node 22.23.2 clean `npm ci` passed.
- Typecheck: 17 tasks passed. Production build: 11 tasks passed.
- Unit suite: 1,740 passed; 1,164 integration tests skipped without their dedicated
  database fixtures. Hosted and MCP CI remain separate required checks.
- Lint: zero errors, 218 existing warnings.
- Isolated Redis 7 container: ioredis 6 RESP2 JSON/TTL cache roundtrip and actual
  BullMQ Queue/QueueEvents/Worker job completion passed; container removed.
- `npm audit` now reports tar as the sole vulnerable package; the two other
  package findings are patched. No force flags or tar override were used.
