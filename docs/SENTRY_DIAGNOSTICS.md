# Sentry diagnostics operations

Sentry remains optional (`SENTRY_DSN`). Errors carry technical context without
household content. No API token is required for capture or browser source maps.

## What an event contains

- `service`: API, worker, web server, edge or browser.
- `release`: images built by CI use `domi-ops@<full Git SHA>`. Custom builds can
  supply the `SENTRY_RELEASE` Docker build argument; local defaults are unversioned.
- `route`: a module such as `/api/health` or `/calendar`, without record IDs,
  search strings or OAuth/invitation parameters.
- Static operation, request method/status or worker job name where available.
- Allowlisted network/database error codes, including codes nested in causes.
  Unknown messages remain redacted; a code is evidence of failure class, not cause.
- Up to 15 HTTP/navigation breadcrumbs with module route, method and status.
- Stack functions, code paths, lines and columns; no variables or runtime values.

Users, household IDs, bodies, cookies, headers, arbitrary contexts/tags, SQL,
console text, DOM breadcrumbs and attachments are discarded. Events explicitly
set the anonymous address `0.0.0.0` because omitting a user alone lets ingestion
infer geography from the transport address. Logs, metrics, tracing and replay
are not enabled by this diagnostic path.
Sentry may count the shared anonymous address as one user; its user counts do not
represent affected people.

## Source mapping

Next emits public browser `.map` assets with source content. This intentionally
exposes application source already maintained in this public MIT repository.
Keep secrets and private fixtures out of browser code. Sentry's project option
to fetch JavaScript sources must stay enabled, and the proxy must serve
`/_next/static/` JavaScript and adjacent maps without authentication. Trusted
same-origin asset URLs survive scrubbing; arbitrary URLs do not.

API/worker TypeScript builds emit adjacent maps; Node starts with
`--enable-source-maps`, including the hosted API compose override. These maps
remain in the image. Next standalone Node also enables source maps. Do not expose
server maps over HTTP or enable capture of runtime values to obtain source context.

## Triage

1. Confirm the event release matches the running deployment. Filter by service,
   module route and error code, then inspect the original source frame and the
   preceding HTTP status. Missing codes are expected for unclassified errors.
2. Correlate timestamps with private service/proxy logs. Do not copy medical,
   credential or request content into Sentry or public GitHub issues.
3. Reproduce the failure and verify a focused fix before resolving it. A socket
   reset or fetch failure alone does not prove an application defect.
4. Verify each deployment's `/config/sentry` reports the intended public DSN and
   release. Trigger one fictional error in an isolated QA flow, confirm original
   source lines and safe metadata in Sentry, then resolve only that test issue.

## Verification on December 5, 2026

An isolated browser fixture used the current scrubber, real browser SDK and the
existing project's public DSN. Its minified asset and code-only source map were
served through a temporary isolated tunnel, without access to application data.
Sentry fetched the map and displayed `probe.ts:36:36` and the original source.

[Synthetic issue DOMI-OPS-R](https://mikewhob.sentry.io/issues/7884600133/) showed
`FETCH_FAILED`, `web.browser`, `/calendar`, the diagnostic release and a sanitized
GET `/api/calendar` 503 breadcrumb. Event `ffe66efa78504f959ab1487f3d1bead5`
showed anonymous IP without inferred geography and zero attachments. Fictional
private user, payload and attachment sentinels were absent from the outbound
event. The test issue was resolved after inspection.

The real API initializer and console integration were also exercised with a
compiled fictional Node fixture and `--enable-source-maps`. Sentry showed
`node-probe.ts:6:15`, `ECONNRESET`, service `api`, module `/api/health`, method GET,
status 500 and the diagnostic release, with no geography or attachments.
[Synthetic issue DOMI-OPS-S](https://mikewhob.sentry.io/issues/7884602325/), event
`94b3b10fe3074a799569d78a7da84205`, was resolved after inspection.

Actual SDK transport regression tests also exercise API and web-server events,
nested error codes, and private scope/attachment stripping. Production builds
emit browser and server maps. This is verification of the diagnostic pipeline;
it does not claim these changes are deployed or fix the five original failures.

The original Q/K browser navigation failures, G TCP read failure, P HTTP socket
closure and N console error remain open. Their original events lack the release,
route, error code and source data required to establish root causes. See the
[original evidence and investigation steps](MAINTENANCE_REVIEW_2026-12-04.md#sentry-investigation).
