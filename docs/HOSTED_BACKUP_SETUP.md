# Hosted control ledger and file backup setup

This is a prepared rollout, not a deployed backup. Production file recovery remains blocked. Beta access, recruitment, lifecycle notices and the proposed recovery/deletion policy stay disabled. This work does not install a purge or change the separate verified deletion-request process.

## Proposed infrastructure and approval boundary

| Resource | Proposed setup | Cost and limitation |
| --- | --- | --- |
| Independent ledger | New managed PostgreSQL 18 cluster, NYC3, dedicated `domi_control` database; trusted source restricted to the existing hosted Droplet and a bounded provisioning source | Single-node 1 GiB starts at $15/month; not highly available. A ledger outage blocks guarded application access. Confirm the actual SKU and quote before creation. |
| Encrypted files | New private Standard Spaces bucket in SFO3, dedicated to one restic repository; no CDN, versioning or lifecycle rules | Existing Spaces subscription covers multiple buckets and 250 GiB combined; storage/bandwidth overages can apply. This is off-host and cross-region, but the same provider/account remains a common failure and credential-compromise boundary. |
| Monitoring | New Healthchecks.io Hobbyist project/check, owner-controlled notification destination; 24-hour period and 6-hour grace | Free plan currently covers 20 jobs. Owner reports no existing monitor. No account/check has been created. Test actual failure and missing-run notifications before enabling the timer. |

Prices checked December 10, 2026: [PostgreSQL](https://docs.digitalocean.com/products/databases/postgresql/details/pricing/), [Spaces](https://docs.digitalocean.com/products/spaces/details/pricing/), [Healthchecks.io](https://healthchecks.io/pricing/). Healthchecks supports [start, success and failure pings](https://healthchecks.io/docs/http_api/). No household data goes into pings. The three ping URLs are secrets, not links for source control or receipts.

Existing SSH permission covers read-only inspection. Creating these resources, scoped keys, server files, services or monitoring requires the owner's approval of this concrete proposal. Source merge does not provision or activate anything. Guard activation and an application release are separate steps after cloud verification. No application storage credentials are replaced.

## Provision the independent ledger

1. Create the separate cluster/database and record the actual cluster ID, endpoint, region and plan in restricted operational evidence. Confirm it is physically separate from the application cluster. Verify managed backup coverage and preserve current append-only ledger history independently of application recovery; never roll it back with application data.
2. Save the provider CA on the server as a root-owned file. Use verified TLS, not disabled certificate verification. PostgreSQL.js accepts `sslmode=verify-full&sslrootcert=/run/secrets/domi-ledger-ca.crt`; mount that certificate read-only in API and worker when activating the guard. Check name/chain verification against the actual endpoint.
3. Generate one installation UUID and two different 32-byte random hex passwords in a private operator environment. Do not print secrets or use command-line password arguments. Set `DELETION_LEDGER_INSTANCE_ID`, `LEDGER_READER_PASSWORD` and `LEDGER_OPERATOR_PASSWORD`. Run `psql -X --file deploy/backup/provision-ledger-roles.sql` using the new control database's admin connection. This executes `deploy/deletion-ledger.sql`, creates fresh reader/operator logins and refuses existing logins; it is not a password-rotation procedure.
4. Verify `domi_ledger_api` has SELECT only, cannot insert/update/delete/truncate, cannot assume the writer role and cannot create schema objects. `domi_ledger_operator` can SELECT/INSERT but cannot update/delete/truncate. Keep its credential out of runtime services. A local non-superuser CREATEROLE/database-owner rehearsal tests these properties; actual provider permissions still need a receipt.
5. Pin the installation UUID and read-only URL for a future reviewed deployment. Leave `RESTORE_GUARD_REQUIRED=false` until the offline replay and actual restored database/storage checks in [DELETION_RESTORE_GUARD.md](DELETION_RESTORE_GUARD.md) pass. Do not place control credentials in an application dump, archive or public PR.

## Prepare the encrypted repository

1. Create the dedicated private backup bucket. Verify no public ACL, public policy, CDN, versioning, lifecycle or replication copies. Limited-access Spaces keys cannot inspect some owner policy APIs; use owner access to verify settings, and capture a metadata-only receipt. A permission denial is not evidence that a policy is absent. See [Spaces API compatibility](https://docs.digitalocean.com/products/spaces/reference/s3-compatibility/) and [bucket-policy key restrictions](https://docs.digitalocean.com/products/spaces/how-to/configure-bucket-policies/).
2. Issue a new **read-only live-bucket key** for List/Get and an independent **read/write backup-bucket-only key** for restic. Do not reuse the application write key or grant either key account-wide storage access. Test source writes are denied and the destination key cannot access the live bucket. The backup key needs List/Get/Put/Delete within its dedicated bucket. Actual GetBucketVersioning permission must work or the job fails closed.
3. Generate a strong random restic password and save it in a separate owner-controlled password manager/recovery location **outside the Droplet**. Save the scoped recovery access procedure there too. Test restore using the saved copy, not the host's file. Losing the Droplet must not lose the only decryption password. A host-compromised writer can still delete this repository; it is not immutable storage or protection from account loss.
4. Build `deploy/backup/Dockerfile` from the reviewed commit; record its immutable local `sha256:` image ID. It pins restic 0.20.0 by digest and locks the existing S3 SDK separately; it does not change application dependencies. Use the image's `restic` entrypoint to initialize the repository exactly once with the private env/password mount, then read `restic cat config` and pin its full ID. Never run init opportunistically in a scheduled job.
5. Prepare `backup.env`, `restic-password` and `image` in an absolute root-owned 0700 directory; each file must be root-owned 0600 and not a symlink. Start from `deploy/backup/backup.env.example`. Use CLI `identify` to compute and owner-review the fingerprint of the actual live endpoint/bucket; set the same installation UUID as the ledger. Keep `BACKUP_RETENTION_APPROVED=false` initially. Populate the three independent HTTPS monitor URLs.

## Install disabled, verify, then activate

After explicit infrastructure/server-write approval, run `bash deploy/backup/install.sh /absolute/private/prepared-directory --apply` as root on the host. It refuses an existing installation, validates configuration, installs private files under `/etc/domi-ops-backup`, receipts under `/var/lib/domi-ops-backup/receipts`, helpers under `/usr/local/libexec/domi-ops-backup`, and two systemd units. It reloads systemd but **does not enable or start the timer**. Updates need a separate reviewed procedure; this installer will not overwrite saved credentials/settings.

The prepared job runs daily at 09:15 UTC with up to five minutes of jitter. It uses a pinned local image, read-only root, dropped capabilities, no swap/core dumps, 512 MiB memory, one CPU, a 384 MiB private tmpfs staging area and a 64 MiB temporary area. Receipts contain IDs/counts/checksums, not object keys or file bodies. Root/Docker administrators can read mounted credentials; restrict administrative access.

A monitor-only failure signals failure, exits 78 and is excluded from automatic service restart, so an already verified backup is not repeatedly recopied/pruned just because monitoring is unavailable. Backup failures and low-memory deferrals retain the bounded restart policy. The snapshot receipt records peak cgroup memory; the fixture uses the same root/capability/security/tmpfs/resource flags as the production job.

Restic uses two S3 connections and 8 MiB target packs to bound temporary pack usage inside the 64 MiB tmpfs. A strict near-limit rehearsal caught temporary-space exhaustion with restic's defaults; increasing host memory/disk staging is not required by this preparation.

The inspected host has 2 GiB RAM, about 914 MiB available and cgroup v2. A run defers and reports failure below 768 MiB available. The first rollout caps current source content at 128 MiB and 10,000 objects. Exceeding that cap fails visibly; review capacity before raising it. Plaintext is streamed into tmpfs only; the container must prove tmpfs, swap disabled and zero core limits. Container removal discards staging. No plaintext host staging or cache is used.

Before enabling a timer, obtain all of these actual cloud receipts:

- Independent ledger identity, enforced reader/operator capabilities, verified TLS and recovery administration separation.
- Actual source permission boundary; private/unversioned destination and repository identity; encrypted backup and full byte-verified restore using the independently saved password. Use a separate private canary namespace/bucket with synthetic data for destructive controls; do not alter live household objects to manufacture a test.
- Restore into a newly created, private, empty quarantine bucket with dedicated restore credentials and an owner-verifiable absence of bucket policy. CLI `recover <full-snapshot-id> --offline --apply` requires explicit `BACKUP_RESTORE_ENDPOINT`, `BACKUP_RESTORE_BUCKET`, `BACKUP_RESTORE_FINGERPRINT`, `BACKUP_RESTORE_ACCESS_KEY`, `BACKUP_RESTORE_SECRET_KEY` and optional region/path style. Unknown policy permission blocks recovery. Do not broaden scheduled backup keys to perform restores. Partial recovery remains quarantined; a nonempty retry is refused.
- An absolute seven-day `retention-plan`; inspect exact candidate IDs, then use `retention-apply --apply --plan-hash=<reviewed-hash>`. A recent verified snapshot must remain. Rehearse expired unique content becoming unreadable, interrupted-prune recovery and unrelated retained content surviving, using the disposable canary repository. Actual production aging remains unverified until time elapses and the first production cutoff passes.
- Tested start/success/failure pings and delivered owner failure **and missing-run** alerts. A local mock response is not delivery proof. Use a short disposable monitor check for the missing-run rehearsal, then verify the production check's 24h/6h settings. A monitor failure does not prevent backup creation, but the job reports failure. Host/service failure before pinging relies on the independent missed-run alert.
- A manually started `systemctl start domi-ops-file-backup.service` with successful restore-verification receipt, safe resource use and owned stop/timeout behavior. Existing application service health must remain healthy. Only after review approve scheduled retention, set `BACKUP_RETENTION_APPROVED=true`, and enable/start `domi-ops-file-backup.timer`. Neither step is performed by source merge or installation.

## Recovery and retention limits

This copies **current source objects** with conditional ETags and before/after inventory checks. It is not a source-version history mirror or a simultaneous database/files snapshot. With a healthy daily schedule, expected file RPO is up to 24 hours; failed/missed runs increase it. Record the manifest time and select a compatible database recovery point, audit database file references against the restored manifest and resolve gaps before reopening. Files created and deleted between daily runs are not captured.

All recoveries are quarantined. Stop/drain ingress, upload signers, shares, workers and external writers. Restore database/files, then replay the **current independent deletion ledger** against the actual recovery targets. Run the uncached restore guard using its SELECT-only reader, verify permissions/unrelated controls and expire outstanding presigned URLs before starting services. Backup recovery returns `trafficMayStart=false`; it never grants permission to serve. Whole-account erasure, external-provider revocation and queue/session cleanup remain separate gates.

Retention uses an absolute UTC cutoff, not `--keep-daily` or a cutoff relative to the newest backup. Explicit approved retention forgets selected snapshots, always runs `prune --max-unused 0` (including retry after an interrupted prune) and verifies all retained data. Shared chunks remain while referenced by a retained snapshot. This proves logical repository removal, not a provider physical-erasure deadline. A failed/stale backup blocks retention rather than deleting the only verified recovery point. Monitor failure and inspect it; do not promise a seven-day maximum in an outage.

Manual database dumps are outside this file repository. Inspection found 15 dumps, four empty and ten nonempty older than seven days. Managed PITR does not age those copies. Inventory, approve and verify their separate rotation before publishing retention claims. Diagnostic/feedback retention and full verified deletion/restore rehearsals remain open. Do not promise or automate the proposed 90-day deletion date.

## Reproduce local evidence

Run from the repository root with local Docker and Node 22:

```sh
node --test scripts/backups/backup.test.mjs scripts/backups/operator.test.mjs
BACKUP_QA_LARGE_BYTES=133169152 node scripts/backups/rehearsal.mjs
node scripts/backups/ledger-provision-rehearsal.mjs
```

The fixtures use only owned disposable containers/networks, synthetic bytes and local MinIO/PostgreSQL. The near-limit rehearsal exercises 127 MiB plus small objects inside the actual 512 MiB job limit, encrypted remote repository, exact read-back, quarantine recovery, seven-day selection/prune, interrupted-prune retry and wrong identity/password controls. It verifies mechanism, not cloud deployment, alert delivery or elapsed aging. CI uploads only metadata `receipt.json` files for seven days; never upload `.qa` configuration/password files.

MinIO's former Docker Hub image is unavailable to a clean runner. The isolated fixture builds the same upstream release from its fixed Git commit and SHA-256-verified source archive using a temporary Go builder (`deploy/backup/MinioQA.Dockerfile`). Go and this fixture image are not production dependencies. Existing application storage/Compose configuration is untouched.
