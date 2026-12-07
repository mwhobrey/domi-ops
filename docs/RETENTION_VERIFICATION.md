# Hosted retention verification and support procedure

## Status: recovery and deletion-date gate closed

The proposed 90-day recovery window begins when read-only access actually starts: beta/subscription end or the end of payment-failure grace. Stripe retries and later cancellation do not restart it. Date messaging is disabled by default; no purge is scheduled or automated. This proposal is separate from the existing **30 days after verification** deletion-request policy and its narrow legal, security and billing-dispute exceptions.

The existing public policy says DigitalOcean database backups are retained seven days and deleted data must not be reintroduced. Those statements are not operational evidence. No production backup rotation, file-backup inventory or anti-resurrection restore receipt has yet been captured for this work. A December 6 Dashboard inspection attempt reached Google passkey verification before the DigitalOcean database inventory; no cloud configuration was changed. Do not claim that production backups have been verified.

## Evidence required before promising deletion

| Asset/process | Repository evidence | Required operator evidence |
| --- | --- | --- |
| Managed Postgres | Runbook calls for daily provider backup and pre-migration snapshot; privacy says seven days | Correct cluster, effective PITR/backup retention, oldest/newest recovery points, rotation and any manual snapshots/exports; no credentials or customer rows in receipt |
| Uploaded files | Household-scoped keys and archive references; individual upload/drive deletion helpers | Actual Spaces bucket/versioning/lifecycle, replicas and backup destinations, multipart/orphan cleanup, all object versions/delete markers and independent backup aging |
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

Diagnostic retention source, checked December 6, 2026: [Sentry event and audit-log retention](https://www.sentry.help/en/articles/13964940-how-long-are-my-organization-s-audit-logs-stored). Account inspection was read-only. Event retention does not establish deletion of organization audit logs or Domi Ops' separate feedback tables.
