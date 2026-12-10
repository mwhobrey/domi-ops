# Independent deletion ledger and restore gate

The ledger suppresses deleted **household records and household-scoped files** after an application restore. It is not an expiry scheduler or a complete account-erasure workflow. Beta access, recruitment and the proposed recovery/deletion policy remain disabled. Do not publish a deletion date from this implementation alone.

## Independent control database

Provision a separate PostgreSQL cluster/endpoint with independent recovery administration. Never include the ledger in an application dump, household archive or application restore. Do not use DNS aliases for the same cluster: the endpoint check rejects equal host/port but cannot prove physical independence. Verify that separation during provisioning. Preserve the latest append-only history and an independent recovery copy; never roll it back with application data.

Run `deploy/deletion-ledger.sql` with `psql --set=instance_id=<installation UUID>` on that control database. Pin that UUID as `DELETION_LEDGER_INSTANCE_ID`. Provision separate LOGIN credentials out of band: API/worker receive only the `domi_ledger_reader` capability; the support operator receives `domi_ledger_writer`. These are NOLOGIN group roles. Reader has SELECT; writer SELECT/INSERT; neither has update/delete/truncate/schema ownership. Triggers also reject changes/removal. Database administrators can still alter/drop objects and require separate protection.

Set `DELETION_LEDGER_DATABASE_URL` to the read-only login on API and worker. Hosted Compose requires `RESTORE_GUARD_REQUIRED=true`; other deployments opt in explicitly. Missing configuration, wrong installation, ledger failure, restored household/orphan rows, file bytes/versions/delete markers or pending multipart uploads block traffic/jobs. The API checks before all routes, including auth, MCP and public shares, and returns generic 503. Workers check at startup and before jobs and owner notices. No successful receipt is stored in application backups. Checks currently scan all tombstones and prefixes without caching; measure that cost before wider rollout.

Hosted deployment runs a read-only preflight with the new image **before** stopping live services. Do not tag/deploy until the independent control database and restricted credentials are provisioned and preflight passes. Source merge does not provision infrastructure. Do not bypass the guard to launch beta access.

The DB package declares the existing S3 SDK directly to share file checks between API, worker and CLI. No new library is introduced. Command: `npm install --workspace @domi-ops/db @aws-sdk/client-s3@3.1183.0 --package-lock-only --ignore-scripts`.

## Verified deletion and offline replay

1. Complete requester identity, affected-adult/dependent authority, exact scope and exceptions in `RETENTION_VERIFICATION.md`. Keep the support case restricted. Its SHA-256 digest references authorization; a digest is not proof of authorization. These tombstones cover whole-household records, not one person's records inside a shared household.
2. **Stop and drain** API, worker, web/share delivery, uploads and external writers. Quarantine restored DB/storage. Expire outstanding presigned URLs and verify no old upload can recreate a deleted key. A guard cannot cancel an already-running request or independent provider action. Never replay against an online household.
3. Supply explicit `DELETION_TARGET_DATABASE_URL`, operator `DELETION_LEDGER_DATABASE_URL`, `DELETION_LEDGER_INSTANCE_ID`, `DELETION_HOUSEHOLD_ID` and `DELETION_CASE_DIGEST`. Run `tsx scripts/deletion-ledger.mts record --approved-household-records-deletion`. It commits the tombstone before changing application data. Repeats are idempotent; partial deletion never removes the tombstone.
4. Supply an authorized target connection and `DELETION_S3_ENDPOINT`, `DELETION_S3_BUCKET`, `DELETION_S3_ACCESS_KEY`, `DELETION_S3_SECRET_KEY`, optional region/style. Run `tsx scripts/deletion-ledger.mts replay --offline --apply`. It reads authoritative tombstones, removes all versions/delete markers/pending multipart uploads in the four household namespaces, then deletes the household through database cascades. Any uncascaded `household_id` row blocks reopening. It has no date-based selection.
5. Run `check` with read-only credentials against the **actual restored DB and bucket**, after all file backup generations are restored. Keep ingress/jobs disabled until it succeeds. Save a metadata-only receipt and unrelated-household checks, then restart guarded services and smoke authorized access.

Namespaces: `drive/<id>/`, `school/<id>/`, `avatars/<id>/`, `households/<id>/shopping/receipts/`. Replay deliberately preserves global user accounts that may belong to other households. User-only feedback/support/billing, external Google/Withings records, session/provider revocation, Redis payloads, backup copies and narrow legal/billing exceptions need their separately verified process. This is not complete privacy erasure. No purge is automated and the existing verified-request policy is unchanged.

## Evidence and remaining file backup gate

Seven control-database integration cases cover identity, endpoint separation, append-only permissions, pre-deletion recording, failed/repeated replay, storage resurrection and an unrelated control.

Owned synthetic run `3f03428917fec179` on December 10 restored a full pre-deletion DB backup and encrypted file versions from disk, checking SHA-256. The separate control DB survived the application restore; the real guard blocked restored records, replay passed the guard, deleted household/share/file data disappeared and the control household/file survived. Ten controls and five cleanups succeeded. Receipt remains `productionGate=BLOCKED`, exit 2: hosted provisioning, actual backup coverage/aging and full privacy deletion are outstanding. Production was untouched.

The hosted read-only recheck found zero current objects, versions, delete markers and pending multipart uploads in NYC3 Spaces; versioning is disabled. Lifecycle and replication inspection return HTTP 403. No independent file-backup job was identified in the bounded host inventory. An empty live bucket is not a backup. The synthetic encrypted restore proves a mechanism, not a deployed schedule, recovery point or aging. Private receipt: `.qa/file-backup-verification-2026-12-10.json`.

To close hosted file backup verification: inspect lifecycle/replication and independent destinations with authorized owner access; verify the deployed job, encryption, off-host destination, alerting and aging for every copy; restore disposable storage and verify checksums plus ledger replay. Existing read-only authorization does not permit enabling versioning, paid storage, broader credentials or host jobs.
