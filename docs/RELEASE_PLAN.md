# Release plans

## v0.15.1 operator and contact update

This patch updates the hosted operator identity and contact links. There are no new migrations or configuration requirements. After the tagged rollout, verify Terms, Privacy and contact links on the public site and hosted app. Founding beta admission and recruitment remain disabled.

## v0.15.0 billing rollout (completed)

The scope, gates and evidence below apply to the December 11 v0.15.0 rollout.

Prepared December 11, 2026. Ships tested billing lifecycle features with beta admission, recruitment, lifecycle notices and recovery messaging disabled. Hosted backup/recovery infrastructure remains deferred in #430 and #431, outside self-hosted release gates.

### Scope

- One bundle at $12/month or $120/year; normal card-only 14-day trial and no public discount.
- Disabled founding beta admission, no-card scheduled expiry, six-month feedback extension and explicit same-household paid continuation/reactivation.
- Correct Stripe Checkout/cancellation parameters and the unchanged 72-hour failed-renewal grace.
- Hosted-only opt-in backup/deletion-ledger preparation. No resource provisioning, restore-guard activation or purge.

### Release and hosted deployment gates

1. Merge the reviewed release PR after CI passes. Root package.json and package-lock.json must both be 0.15.0. Migrations 0111_founding_beta and 0112_billing_lifecycle_notices require admin migration and application-role re-grant.
2. Validate the deployed revision, migration registration/hashes, restricted app role, capacity and current custom-format database snapshot. Preserve local Caddy/configuration, rollback images and household/member/session baselines. This snapshot is deployment protection, not completion of deferred file backup/recovery.
3. Before tagging, block /api/billing/checkout, /api/billing/beta/checkout and /api/billing/keep/confirm at every serving edge. Drain outstanding creates. Keep signed webhooks, health and authorized reads/exports available. Reconcile old pending intents against original Stripe identities; never rotate keys or create a second subscription for an unknown outcome. Unresolved outcomes hold deployment.
4. Keep FOUNDING_BETA_ENABLED, BILLING_LIFECYCLE_NOTICES_ENABLED, RETENTION_RECOVERY_POLICY_ENABLED and RESTORE_GUARD_REQUIRED false. No real tester codes, application publication, recruitment or purge.
5. Tag the verified release SHA once. The normal tag workflow publishes images and runs deploy/deploy-hosted.sh --migrate: admin migration, app-role re-grant, pending check, then startup. Migration failure leaves API/worker paused for operator recovery.
6. Verify exact image revisions, migrations, restricted role, disabled flags, preserved household/member/session counts, API/worker health, login, public pages and demo. Restore the preserved Caddy configuration to reopen standard Checkout only after verification. Beta admission remains disabled.
7. Publish release notes after hosted verification. WHome is a separate rollout requiring its own checks and preservation of legacy volumes/local overrides; this task deploys hosted only.

### Evidence and boundaries

FOUNDING_BETA.md records actual sandbox signup/expiry/conversion/renewal receipts, controlled application-time access/SMTP/reminder checks and card-only contract probes. Code CI and isolated receipts complement live checks, not replace them.

The homeschool SEO window stays December 7 through January 3. Do not repeat indexing or reset the comparison window. No deletion-date promise, recovery-policy activation, hosted resources or backup job is included.
