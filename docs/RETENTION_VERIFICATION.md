# Hosted retention verification and support procedure

## Status: recovery and deletion-date gate closed

The independent ledger and runtime restore gate are now implemented and synthetically tested; see `DELETION_RESTORE_GUARD.md`. Historical negative-control receipts below predate that implementation. Hosted control-plane provisioning, actual file-backup coverage/aging and complete privacy-deletion checks remain open. Source implementation does not establish production readiness or authorize a purge.

The proposed 90-day recovery window begins when read-only access actually starts: beta/subscription end or the end of payment-failure grace. Stripe retries and later cancellation do not restart it. Date messaging is disabled by default; no purge is scheduled or automated. This proposal is separate from the existing **30 days after verification** deletion-request policy and its narrow legal, security and billing-dispute exceptions.

The existing public policy says DigitalOcean database backups are retained seven days and deleted data must not be reintroduced. On December 7, authenticated inspection of the Domi Ops managed PostgreSQL cluster's restore dialog confirmed seven-day point-in-time recovery, with selectable dates from November 30 through December 7. The dialog was canceled without creating or restoring a cluster. This verifies the available recovery window, not physical erasure of aged backup copies or deleted-record suppression after restore.

The December 7 cloud inspection found the Spaces bucket empty, with versioning and access logs disabled, restricted file listing and CDN enabled. The hosted Droplet has no automated backups or snapshots; the account's volume snapshot inventory is empty. On December 10, authorized read-only SSH inspection confirmed the running v0.14.4 API uses DigitalOcean Spaces in NYC3, rather than the separate self-host MinIO configuration. A read-only SDK probe counted zero objects, versions and delete markers and confirmed versioning disabled. The application credential received HTTP 403 for lifecycle-rule inspection; lifecycle rules remain unknown. Empty storage does not prove file backup or deletion coverage.

The bounded host inventory found no Domi Ops backup/rotation job in the inspected system and user cron locations, systemd unit locations, or custom-script directories, and no common backup CLI on PATH. This does not exclude an unobserved external backup service. It did find 15 manual dump files: four empty and eleven nonempty (8,557,170 bytes total). Ten nonempty files were older than seven days. Their timestamps range from October 19 through December 6, 2026. Both backup directories and `/root` are mode 0700; two files are mode 0644 inside those restricted parents. Contents and encryption were not inspected. The provider's seven-day PITR window does **not** establish seven-day aging of these manual copies. No remote files or settings were changed.

Private metadata-only receipts are retained locally under `.qa/backup-host-metadata-2026-12-10.json`, `.qa/backup-storage-probe-2026-12-10.json` and `.qa/backup-jobs-probe-2026-12-10.json`. They contain no customer rows or credential values. Actual independent file backups, manual-copy rotation and physical backup aging remain unverified.

## Evidence required before promising deletion

| Asset/process | Repository evidence | Required operator evidence |
| --- | --- | --- |
| Managed Postgres | Seven-day managed PITR observed December 7; ten nonempty manual dumps older than seven days found December 10 | Resolve manual-copy rotation, verify physical aging and production restore suppression; current rotation gate fails |
| Uploaded files | Deployed NYC3 Spaces endpoint verified; empty/versioning off; lifecycle inspection denied; no host backup job identified in inspected locations | Independent backup coverage and aging, multipart/orphan cleanup and full object/version deletion remain unverified |
| Diagnostic events | Authenticated Dashboard shows the `mikewhob` organization on Developer plan, project `domi-ops`, US storage region. Sentry's current Help Center documents 30-day event retention for free Developer; audit logs are separate and retained indefinitely | Event retention basis verified by observed plan plus current vendor documentation; actual aging, separate feedback/attachment/export copies and support-held records still require rehearsal |
| Optional metrics/feedback | Separate global `telemetry_events` and `telemetry_bug_reports`; feedback may contain a reply email | No general prune job was found. Establish and verify explicit operational retention, including private applications/feedback and support exports, before publishing a duration |
| Shares/integrations | Archive excludes public bearer links and provider credentials | Revoke sessions, MCP/OAuth grants, invitations, share tokens, push endpoints, pending uploads and queued provider work; record what remains at Google/Withings/other independent providers |
| Restore suppression | Archive restores to an empty same-schema destination | An independent deletion ledger, replay against restored DB and all object versions before traffic/jobs restart; deletion ledger must survive restoration of an older DB |

## Verify the requester and authority

1. Open a private support case with a random case ID. Record scope: one account, that person's records, an entire household, export, or operator-assisted archive. Do not infer entire-household authority from a billing email or a Stripe payer name.
2. Ask the requester to initiate from their authenticated Domi Ops account, or verify control of the already-recorded account email with a short-lived one-time challenge. Never ask for passwords, medication details, children's details or a payment card. Use a second independent verified channel for account compromise or email-change cases; escalate conflicting claims.
3. Recheck current membership, role and revocation status in the live system. Household-owner status does not authorize disclosure of other adults' private records. Confirm affected adults' authorization, account-specific requests, former members, and authority to represent dependents; unresolved/conflicting authority is a blocker.
4. Confirm exact account/household identifiers privately, destination and scope with the verified requester. Store authorizations and the verification date in restricted support records. Start the existing 30-day clock when identity and authority are verified. Enumerate any narrow exception, record category, reason and review date; do not retain the whole household for an open invoice.
5. Permission-limited in-app reports/exports remain available during read-only recovery. Full household archives are operator-assisted, include private records and require the additional authorizations in `HOUSEHOLD_ARCHIVES.md`. Use a separate transfer key delivered by a different verified channel, an approved destination and a short-lived transfer. Archives exclude service encryption keys, provider tokens, billing, sessions and public share/invitation tokens. Record recipient acknowledgment and remove support working copies according to the verified support retention schedule.

## Synthetic deletion and restore rehearsal

Use only an owned isolated synthetic fixture, separate source/restore databases and a disposable object-store namespace. Refuse production URLs, a nonempty restore target or a mismatched fixture marker. Do not rehearse by deleting a real household.

1. Seed at least two households, owners, another adult's private data, dependent records, files in every namespace, a public share, integrations/MCP credentials, pending uploads and reminder/provider jobs. Preserve an unrelated household as a control.
2. Exercise read-only before and after cutoff as each role. Export only permitted rows and files; owner status must not expose another adult's private records. Attempt writes and product jobs after the cutoff. Reactivate before the proposed recovery deadline; verify the same ID, data, files and ACLs and no stale reminders.
3. Capture an encrypted synthetic DB/object backup and a separate deletion ledger outside that backup. Rehearse the verified-request workflow. Revoke credentials, shares and jobs, then remove or anonymize only the approved scope. Enumerate storage references before cascading DB rows so object deletion is not lost.
4. Verify current DB, object bytes and versions, external-link revocation, pending work, support copies and exceptions; confirm the control household remains intact. A successful SQL cascade alone is insufficient.
5. Restore the pre-deletion backup into the empty isolated target. Keep API, workers and outbound integrations off. Reapply the independent deletion ledger to database rows and files before allowing reads, exports or jobs. Attempt to access the deleted records, bearer links and object versions. Fail the rehearsal if any return.
6. Demonstrate backup rotation/aging for every retained copy, including manual snapshots and file backups. Save timestamps, identifiers, counts and pass/fail results without personal content or secrets. An encrypted portability archive test is useful but does not prove backup aging or deleted-record suppression.

Do not mark this rehearsal passed until its executable workflow and receipts exist. The current task has no verified whole-household purge/independent deletion-ledger implementation; that remains a concrete launch-policy gap. Keep `RETENTION_RECOVERY_POLICY_ENABLED=false`, publish no 90-day deletion date, and automate no purge while it remains open.

### December 10 isolated negative control: production gate blocked

Run `node scripts/hosted-qa/retention-rehearsal.mjs --state <checkout>/.qa/hosted/state.json` against an existing owned local hosted-QA stack. The script validates the local Docker context, state marker and Compose container ownership. It creates two random, marked databases and two fresh local object buckets; only schema is copied from the QA database. It never accepts a production URL or household ID. Exit 1 means a harness/control/cleanup error; exit 2 deliberately means the production retention gate remains blocked, even when all negative controls and manual replay checks succeed.

Run `4e41750196e9575c`, finished December 10 at 16:22:23 UTC, established:

- A versioned object delete marker leaves older bytes behind; deleting all fixture versions removes them.
- Restoring an encrypted pre-deletion database backup and captured synthetic file versions resurrected the deleted household, file and share token.
- After validating a separate synthetic deletion ledger, manually deleting the fixture IDs removed those restored records and all file versions, while the control household and file survived. This initial run did not derive deletion IDs from the saved ledger.
- Both owned databases and both buckets were removed successfully. Production was untouched.

The private receipt is `.qa/retention-rehearsals/4e41750196e9575c/receipt.json` in the original QA checkout. This is a limited failure demonstration plus a **manual test-only** replay, not a production deletion or restore-suppression implementation. It does not exercise every integration, role, credential, queued job, support copy or backup-aging path. Do not count it as the required whole-household deletion receipt or use it to publish a deletion date. A production-independent ledger and enforced pre-traffic restore replay remain missing.

Repeat run `7f829bc2369ade4c` at 16:35:44 UTC added explicit MinIO/gateway ownership and loopback-port checks plus an empty restore-target check; all seven controls and four cleanups succeeded with expected exit 2. Review then corrected the replay to read both household and user deletion IDs from the validated saved ledger. Final run `f49066ab8e128510` at 16:48:11 UTC reproduced all seven controls and four cleanups using those ledger values. Receipts use the same local directory layout.

Database creation intent is registered before creation, so cleanup also reconciles a partially committed creation. A fault injected between `CREATE DATABASE` and its ownership comment (run `5b86bb890c551bb2`) produced expected exit 1 and explicitly reported the unmarked residual as failed cleanup; the script refused to drop it. That exact, empty synthetic residual was manually removed after inspection. Private receipt: `.qa/retention-partial-create-control-2026-12-10.json`. This is failure reporting, not permission to remove an unmarked database.

Diagnostic retention source, checked December 6, 2026: [Sentry event and audit-log retention](https://www.sentry.help/en/articles/13964940-how-long-are-my-organization-s-audit-logs-stored). Account inspection was read-only. Event retention does not establish deletion of organization audit logs or Domi Ops' separate feedback tables.
