# Release cut: v0.14.0

Prepared December 5, 2026. Minor release carrying the health management and
comparison features merged since v0.13.0, dashboard fixes and privacy-safe Sentry
diagnostics. Use [RELEASE_PROCESS.md](RELEASE_PROCESS.md) for the procedure.

## Scope

- Health medication member isolation, searchable directory and group labeling;
  cross-comparison across tracked health series, dual axes and correlation summaries.
- Dashboard #385: disabled calendar cards, household month and Today, collapsed
  check overlays and the goals module flag.
- Diagnosable Sentry errors with classified codes, release/service/module-route
  metadata, sanitized breadcrumbs and source mapping; private data remains stripped.
- Application/build dependency maintenance; incremental assistant permission and
  consent fixes; marketing blog, RSS, share metadata and billing copy.

No new database migration or required configuration change from v0.13.0. Keep
existing sessions, grants, optional capabilities and deployment flags. Sentry is
optional; published images set the full commit SHA as their release. Public browser
maps contain application source from this public repository, not runtime values.

RevenueCat PR #403 and native app publication are deferred. The five historical
Sentry issues remain open pending fresh evidence; enabling diagnostics does not
establish or fix their root causes. See [SENTRY_DIAGNOSTICS.md](SENTRY_DIAGNOSTICS.md).

## Release and deployment gates

1. Merge dashboard/Sentry PR #408 only after CI and review are green.
2. Update root package/lockfile versions and date the Unreleased changelog as
   v0.14.0. Verify the release PR and merge it before selecting the release SHA.
3. Check that v0.14.0 does not exist, tag the verified SHA once, and monitor all
   image builds and the tag-triggered hosted deployment. Never replace the tag.
4. Before deployment, validate custom-format PostgreSQL backups and retain server
   configuration, prior revisions and image pins for both hosted and WHome.
5. Hosted uses `deploy/deploy-hosted.sh --migrate`; WHome uses its existing
   `deploy/update-prod.sh`, legacy volumes and local restricted-role MCP override.
   Preserve server-local changes. Ensure the overridden API Node command enables
   source maps too. Do not change assistant capabilities or role permissions.
6. Verify exact image revisions, healthy API, worker readiness, no unexpected
   restarts, migrations, household/member/session counts, login and public health.
   Confirm `/config/sentry` release and publicly accessible linked browser maps.
7. Capture fictional diagnostic events through the shipped SDK, inspect safe
   metadata in Sentry, and resolve only the synthetic issues. Publish release notes
   after deployment verification; keep detailed receipts outside the public repo.

Browser and API source-mapping/privacy checks have already passed against real
Sentry using isolated fictional fixtures. They complement CI and do not replace
verification of the running release on both deployments.
