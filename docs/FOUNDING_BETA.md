# Founding beta and household lifecycle

## Release boundary

The implementation was merged in PR #423 behind disabled flags, after the v0.14.4 SEO deployment. Merging source is separate from deploying or enabling the beta; this is not a launch receipt. No tester codes have been issued, no beta has been enabled, and no invitations have been sent.

The bundle remains $12/month or $120/year. Public Checkout requires a card, starts a 14-day trial for fresh signups, and offers no promotion-code entry. Reactivation has no second trial. Migrations 0111 and 0112 add beta admissions, explicit paid-choice intents, access dates and owner-notice receipts. Apply with the admin connection, then re-grant the restricted app role using the normal deployment pipeline.

Keep these independent flags false until their gates pass:

| Flag | Enables | Required evidence |
| --- | --- | --- |
| `FOUNDING_BETA_ENABLED` | Private code redemption route | Real sandbox admission, duplicate/out-of-order webhook, expiry with and without an attached card, and explicit conversion receipts |
| `BILLING_LIFECYCLE_NOTICES_ENABLED` | Worker owner-email checks every minute | Restricted-role tests, captured SMTP notices, failed-renewal/grace/recovery sandbox run; current retry settings rechecked |
| `RETENTION_RECOVERY_POLICY_ENABLED` | Proposed 90-day recovery date and warning | Verified deletion, objects/integrations/shares, backup rotation and restore suppression rehearsal |

There is no purge scheduler in this change. Enabling recovery messaging does not schedule deletion. Do not enable that messaging or promise a purge date before the retention gate is complete.

## Admission and feedback

`/beta` is an unlisted, noindex admission page, not the application form or a public discount. Domi Ops validates a high-entropy one-use code, its approved adult email, expiration and browser/account reservation before contacting Stripe. Only digests are stored for the code/email binding; email hashing is not a promise of anonymization. Invalid, expired, redeemed or differently reserved codes cannot grant access. Preserve the raw code privately when issuing it; it is displayed once by the operator CLI.

`scripts/founding-beta.mts --help` documents issuance and feedback extension. Use explicit `BETA_DATABASE_URL` for the restricted application role; extension additionally requires `BETA_STRIPE_SECRET_KEY`. Do not use production credentials for rehearsal or paste keys/codes into issues, commits, screenshots or chat. Issue only after an adult applicant is approved. Existing households need operator eligibility review rather than a second household.

Checkout uses a 60-day trial with no required payment method, not a coupon. The existing webhook provisions the household. Before granting beta access, the webhook verifies and sets both `trial_end` and `cancel_at` to the same deadline; missing-payment-method cancellation is an additional defense. A later attached card must not override scheduled cancellation. Checkout has no `cancel_at` creation parameter, so real webhook delivery and the card-attached expiry case are mandatory launch tests.

Private feedback extension moves both deadlines to six calendar months from the original start, preserving time of day and clamping month-end dates. It does not add six months to the current end. The owner sees the exact timestamp and household time zone and receives an extension notice. If the owner already opted in while still trialing, the changed date restores no-charge scheduled expiry and requires fresh paid consent. A provider feedback marker reconciles a successful extension followed by a DB rollback. Repeating the extension after it was applied preserves any newer owner choice. An expired/canceled or already-paid subscription requires operator review; never silently start a paid subscription to extend feedback access.

## Keep this household

Only the current, unrevoked owner may quote or confirm. The owner chooses monthly or annual, sees the fixed price and first charge date, then checks explicit recurring-payment consent. A durable confirmed intent and Stripe idempotency key prevent parallel attempts from creating multiple paid subscriptions. Unknown outcomes older than Stripe's idempotency window require reconciliation rather than replay.

Before expiry, Checkout is **setup mode**: it collects a card without charging. A verified completed SetupIntent updates the existing subscription's selected price and clears scheduled cancellation, while retaining the quoted trial end. If the end date/status changed before completion, leave cancellation intact and require fresh review; do not charge under stale consent. A provider metadata marker lets webhook retries reconcile a provider success followed by a database failure.

After expiry, Checkout creates paid access on the existing customer without any trial fields. Completion must validate the recorded owner, customer, plan, paid status and intent. Reuse the household ID; never reset domain records, file keys, members or permission settings. Full-private-data archives exclude beta code hashes, paid-choice intents and notice receipts alongside other billing/authentication material.

## Failure and recovery

Dashboard inspection on December 6, 2026 found both test and live card retries set to Smart Retries, up to **eight attempts within two weeks**. Live settings leave the subscription past due on first renewal failure, cancel after all retries fail, and leave the invoice past due. Live card-failure, trial-ending and upcoming-renewal email switches were off. No Stripe setting was changed. Recheck before enabling notices; this is observed configuration, not a permanent vendor default.

Domi Ops retains its separate **72-hour grace** from the first failure. Retries do not restart the clock. At the cutoff, mutations and product jobs/reminders stop; permission-limited reads and exports remain available. Successful payment restores the same household. Later Stripe cancellation must preserve the earlier read-only start. The worker sends failure, read-only and recovery notices only to current owners and warns seven days before unconverted beta expiry.

Notice receipts are durable per household, subscription, owner, kind and access-window anchor. Workers serialize delivery and re-read current state before sending; normal polling/retries do not repeat delivered messages. SMTP acceptance and database commit cannot be atomic: a process/database failure after acceptance can still produce a duplicate on retry. A stable Message-ID reduces duplication; do not claim exactly-once email delivery. A failed household does not prevent checking the rest. No household content is included in email or failure logs.

## Verification ledger

| Check | Current evidence | Remaining gate |
| --- | --- | --- |
| Standard billing | Real monthly/annual card-required Checkout, native webhook/setup/owner login, one household/subscription, $0 initial invoices and 14-day trials; $12/$120 prices | Passed in the owned sandbox; public launch remains disabled |
| Beta admission/conversion | Eight restricted-role cases plus native fresh no-card signup, code rejection/retry, test-clock expiry with/without later card, extension and explicit pre/post-expiry annual conversion preserving household, actual file bytes, members and permissions | Passed with clock/replay boundaries below; privacy and hosted recovery gates remain separate |
| Grace chronology | Real renewal fails twice and automatically recovers the same invoice/subscription through native webhooks; first-failure anchor survives retries. Date-only application time verifies the 72h write/reminder cutoff, authorized reads/exports and stale/deduplicated reminder recovery | Controlled application and actual worker-wrapper checks pass; not an elapsed-time scheduler soak |
| Owner notices | Actual SMTP captured in isolated Mailpit: one owner failure, read-only and recovery notice each despite repeated lifecycle runs; cutoff/Settings/retry wording checked | Passed in the isolated fixture; production notices remain disabled |
| SEO | Live desktop/mobile renders captured; links/demo verified; single successful indexing request retained | Mobile screenshot release is publishing separately; indexed recrawl confirmed December 7, comparison window December 7–January 3 awaits complete data |
| Retention | Existing archive boundary reviewed; new billing tables excluded | See `RETENTION_VERIFICATION.md`; no deletion-date promise or purge enablement |

The saved Stripe test API key initially returned HTTP 401. The owner first deferred API access, then authorized and completed Stripe CLI OAuth on December 11. The application follow-up below supersedes that authentication blocker. Keep recruitment closed until all remaining lifecycle and privacy gates pass.

### December 10 Stripe Dashboard provider control

An isolated test-clock subscription was created directly in the authenticated Stripe **test** Dashboard, without a card, at $12/month with a 60-day trial. Both trial end and explicit scheduled cancellation were February 8, 2027 at 10:23 AM GMT-6. A synthetic Visa 4242 test card was attached afterward. Advancing the clock to February 9 showed the subscription canceled on February 8, no future invoices, exactly the initial $0 paid invoice, and **no payments**, with the card still attached. Screenshots were inspected in the browser. No live transaction or Domi Ops household was created.

Private review identifiers: clock `clock_1UlA8eEsoyCSTSlLOGacTjvL`, customer `cus_VmjcMC1rpFxq6q`, subscription `sub_1UlAC0EsoyCSTSlLDBpTNMrY`, initial invoice `in_1UlAC0EsoyCSTSlLWnc8fW22`. These are sandbox objects, not credentials.

This verifies the provider's scheduled-cancellation defense with a later card attachment. It does **not** verify Domi Ops Checkout, beta-code admission, webhook provisioning, permission preservation or explicit paid conversion. The application-to-Stripe authentication blocker remains. Standard monthly/annual Checkout, no-card expiry through the app, feedback extension, same-household conversion before/after expiry and real failed-renewal/retry receipts remain mandatory. All three flags above and recruitment stay disabled.

### December 10-11 billing and recovery checks

Fresh checks from main `adb08f3` passed **40 tests with no skips** against owned, isolated PostgreSQL fixtures using the restricted application role: 37 billing, beta, access-policy and worker checks plus three owner-notice checks. Both owned containers were removed afterward. These exercise code validation before provider calls, webhook duplication/order, explicit consent, stale quotes, preserved household/file metadata/member permissions, reactivation without another trial, the unchanged 72-hour cutoff, stale-reminder suppression and owner-notice retry/deduplication. Stripe is synthetic in these application tests.

The authenticated Stripe **test** Dashboard supplied separate provider evidence. The previously expired synthetic beta customer was reactivated at $12/month without a second trial: one active subscription, the original canceled subscription retained, and an immediate paid $12 invoice. Its next monthly renewal was then charged against Stripe's synthetic decline card. The same renewal invoice showed five failed activities through simulated March 17 while the subscription remained past due. Restoring the existing good synthetic card and advancing the clock to March 24 let an **automatic retry** pay the original invoice and restore the same subscription to active. No manual charge, replacement subscription, real funds, real household or production setting was involved.

Private receipts: `.qa/billing-e3728842af334f6599c90f7d057e92f3/receipt.json`, `.qa/billing-3a28753624f140e798daa547330b1f7a/receipt.json` and `.qa/stripe-dashboard-controls-2026-12-10.json` in the billing-acceptance checkout. Provider simulation dates are not application wall-clock deadlines, and a provider customer ID is not proof of household preservation.

At the end of that Dashboard-only run, application authentication and the real app receipts remained blocked. The following application run supersedes that status. Feature flags and recruitment remain disabled; hosted backup and independent deletion-record follow-ups remain deferred in #430 and #431.

### December 11 application-to-Stripe sandbox follow-up

An owned loopback-only fixture runs actual application routes against Stripe's sandbox through an official CLI-backed SDK HTTP transport. Application parameters, API version and idempotency keys are preserved; OAuth credentials stay in the system credential store. PostgreSQL uses the restricted application role, files use an owned ephemeral MinIO instance, and mail is captured locally. Native webhook forwarding accepts only the fixture's synthetic customer IDs. Production, existing QA services and public feature flags are unchanged.

Real Checkout exposed two integration failures: default Managed Payments required a product tax code, and subscription updates cannot combine `cancel_at` with `cancel_at_period_end`, even false. Checkout now explicitly retains standard Stripe billing, and deadline/continuation updates send only `cancel_at`. No account-wide Stripe setting changed. Regression fixtures reject conflicting cancellation parameters.

Monthly and annual card-required signups completed real Checkout, native signed webhook provisioning, setup and owner login. Each has one household/subscription, a paid $0 initial invoice and a 14-day trial. Prices are $12/month and $120/year; first paid invoices are December 25. Fresh no-card beta admission also completed native webhook provisioning with matching 60-day trial/cancellation deadlines. Invalid, expired, already-used and wrong-email codes fail; a pending same-browser retry returns the same session.

Test-clock fixtures completed no-charge expiry with and without a later-attached card: one $0 invoice each, zero PaymentIntents, canceled subscriptions and application write refusal (402). Authorized reads, report previews and file downloads remain available; restricted-member private-file access stays 404. Feedback moved both dates to June 11, exactly six calendar months from the December 11 start. Explicit annual continuation retained the original subscription and extended trial end without charging. After-expiry annual reactivation paid $120 without another trial and retained the same household/customer with exactly one active subscription. Both conversions preserved history, actual stored file bytes, members and permissions.

Initial pre-fix beta events were explicitly replayed from real provider events with the local fixture signing secret after repair. A separate fresh signup proves native signed delivery. Clock fixtures seed pending customers and do not claim elapsed wall time or fresh customer creation. Provider dates and application time are simulated separately; private receipts retain these boundaries.

The paid annual household's next real renewal failed twice. Restoring its good test card let the third automatic attempt pay the same $120 invoice and restore the same subscription through native webhooks, without a manual charge. Actual retries preserved the first-failure anchor. Two application checks use a Date-only simulated clock anchored to that real database state: writes/reminders work during grace, stop at 72 hours, and authorized reads/report previews/file downloads survive. Recovery restores writes, suppresses stale reminders and creates exactly one next due reminder under duplicate worker calls. Actual SMTP captured in Mailpit contains the cutoff, Settings instructions and retry wording, with one owner failure, read-only and recovery notice each despite repeated lifecycle runs. These are controlled application/worker-wrapper checks, not a scheduler soak.

Annual continuation also first paid $120 on June 11 at exactly its quoted timestamp, on the original subscription. Owner browser verification shows the beta deadline/time zone, plan price and first charge date; consent starts unchecked and confirmation stays disabled. Sandbox retries were rechecked on December 11: eight Smart Retry attempts within two weeks. No Stripe setting changed.

Before deployment, block new requests to `/api/billing/checkout`, `/api/billing/beta/checkout` and `/api/billing/keep/confirm` at every serving edge/replica, then drain in-flight creates. Keep signed webhooks and authorized reads/exports available. Reconcile all unresolved old intents against their original customer/session/subscription before changing the request body. Do not rotate an idempotency key or silently create a second subscription for an unknown outcome. If reconciliation is incomplete, keep admission blocked and postpone rollout. Deploy and verify the new revision before reopening standard Checkout; beta remains disabled. No route block or deployment was performed in this verification run. The initial failed sandbox attempt had zero sessions before a deliberately new fixture was started. No beta or Keep flow has been deployed or enabled for real testers.

Final contract inspection found that mandatory payment-method collection still offered non-card alternatives. Standard Checkout now explicitly allows only cards. Fresh actual app-route/Stripe session probes confirm `payment_method_types=[card]`, mandatory collection, $0 today and the unchanged 14-day/$12-monthly/$120-annual terms. Both uncompleted probe sessions were expired without subscriptions. These narrow contract probes supplement the earlier completed card signup/webhook receipts.

Forty restricted-role regressions, repository typechecks and both real-webhook-backed application phases pass. Separate privacy/retention and hosted recovery readiness remain open. Beta access, recruitment, lifecycle notices, recovery messaging and purge remain disabled.
