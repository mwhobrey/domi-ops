# Founding beta recruitment packet (unpublished)

## Go/no-go

Recruitment remains closed by owner instruction. The real sandbox billing receipts in [FOUNDING_BETA.md](../FOUNDING_BETA.md) now pass **no-card signup → no-charge expiry**, including a later attached card, and **explicit paid conversion into the same household**. v0.15.0 is deployed with beta admission and lifecycle/recovery notices disabled. These receipts do not authorize invitations or publication. Hosted backup/control concerns #430/#431 are deferred, separately from this release; do not promise a deletion date or enable purge.

Recruit five adult family caregivers who handle recurring medications and sometimes hand off to another adult, and five adult homeschool organizers who track days, hours and records. Ask for two weeks of real use and short private feedback. Do not request a public review. Start with personal LinkedIn, then reuse on X/Bluesky. Ask for introductions. Obtain the relevant group's admin permission before any community post. No post, message or invitation has been sent.

## Two sample-data walkthroughs

Each walkthrough should take about a minute and use only the fictional Rivera household. The public demo is read-only; it demonstrates existing records and controls, not a completed write. Actual workflow completion is measured later in the tester's own beta household. Never put real medication names, health readings, children's names or school records in demo recordings.

**Caregiver preview:** open the sample [Health demo](https://demo.domi-ops.com/health) as Parent. The completed 60-second captioned walkthrough shows Maria's recurring doses, existing taken/skipped/missed history, and the separate event/medication/dose/report sharing controls. The current sample has no medication groups or configured adult sharing, so the export does not claim group completion, logger attribution or a completed handoff. James's displayed access is None. No dose, permission or household data was changed. Use the existing fictional labels; do not offer dosing advice.

**Homeschool days and hours:** the completed 60-second captioned walkthrough opens [Records](https://demo.domi-ops.com/school/records) as Parent, shows Lucas's 19 days / 26.5 hours, switches to Sofia's 18 / 46.5, shows multiple hours entries on one date, and opens her populated transcript for July 1, 2026 through June 30, 2027. Counts were reverified on December 11; nightly seed dates move. Families choose their own requirements and grading scale. No attendance or settings were changed.

Both private MP4 exports use actual v0.15.0 browser screenshots, 1920×1080 H.264, exactly 60 seconds each, with burned-in captions and a persistent fictional-data/read-only label. They are guided still-image walkthroughs, not continuous screen recordings. Original JPEGs, subtitle files, videos and `demo-receipt.json` are in the owner's local `domi-ops-beta` review artifact folder, not deployed or uploaded. Video hashes: caregiver `2e5ec9dae074dbed18cfcad19dce3c4cb2e275688bcbd1163c1ef34cdcd60f63`; homeschool `e506c673cb468f3bc17f0b609e427d9a4f8ad8f8094a69ebf7f206e2fb2ccbe8`. Inspect exported frames before sharing; do not substitute real household data.

## One private application

An unpublished Google Forms draft is saved in the product owner's account. Its editor is restricted to that owner, response summaries are off, and it cannot accept responses until published. Share the responder link only after the go/no-go gate. No public response sheet, household contents, attachments or free-text health/child fields. Code redemption at `/beta` is a separate admission step after operator approval.

| Field | Input |
| --- | --- |
| Adult contact email | Email, required; used only for application, beta access and private feedback |
| Workflow/cohort | Fixed choices: recurring medications with occasional adult handoff / homeschool days, hours and records / both; operator assigns one cohort for the ten-place tally |
| Participation | Required checkbox: can try the relevant workflow for two weeks and provide brief private feedback |
| Contact permission | Required affirmative choice: may contact me privately about this application and beta |
| Optional measurement follow-up | Optional yes/no permission to discuss pilot measurement; obtain separate actual measurement consent after explaining access and retention |

Tell applicants: “Please do not include health details, medication names, children's names, dates of birth or school records. This form is for an adult contact and workflow fit only.” Do not add a general “tell us your situation” box. The draft validates the manually entered adult email and does not collect the respondent's Google account email or require Google sign-in. The submit-another-response link and public results summary are off; confirmation explains that approval is not automatic and contact uses the adult email provided. December 11 browser inspection verified one editor (owner), Restricted editor access, unpublished status and zero responses. No responses or invitations have been collected or sent.

Draft internal handling schedule for approval before collection: review declined/withdrawn applications for manual removal within 30 days of the decision; review selected testers' contact and identifiable feedback for removal within 90 days after their cohort ends. Keep only consented, content-free measurement and feedback-completion markers needed for the pilot, and separate any records required for billing or verified deletion requests. These are proposed operator review targets, not a published promise of complete erasure, a household recovery cutoff or an automated purge. Document actual removal and downstream copies when collection begins. Adult contact is used only for the application, beta access and private feedback; withdrawal and application data removal requests go to `privacy@mikewhob.com`. The separate verified deletion-request process remains unchanged.

## Personal LinkedIn draft

I'm putting together a small founding beta for Domi Ops, the household tool I'm building for homeschooling and everyday coordination.

I'm looking for five family caregivers who manage recurring medications and sometimes hand off to another adult, and five homeschool organizers who track days, hours and records.

I'd like two weeks of use and a short private conversation about what worked and what got in the way. No public review needed. Approved testers get 60 days with the full bundle, no card required, ending without billing. Completing private feedback extends that to six months total. Continuing afterward is an explicit choice at $12/month or $120/year.

There are two short demos with fictional household data and one private application. If this sounds useful, or you know someone who fits, I'd appreciate an introduction. Please keep health and child details out of comments and messages; the application only asks for adult contact information and workflow fit.

Insert verified demo/application links only after the gates pass.

## Outreach copy

[Finished outreach drafts](FOUNDING_BETA_OUTREACH_DRAFTS.md) include LinkedIn, a three-post X/Bluesky thread, an introduction request, a group-admin permission request and private-feedback wording. Link placeholders stay in place until the owner opens recruitment and approves the destinations. No copy has been posted or sent.

## Private feedback and measurement

Ask: “Which workflow did you finish first? Did you return during the second week? What made the next use easier or harder? What would need to change before you would choose to pay?” Ask for descriptions of usability, not copies of private records. Record completion of feedback separately from the substance so extension does not require storing sensitive content.

| Signal | Definition | Record separately |
| --- | --- | --- |
| First workflow completed | Caregiver completes the chosen group/log/handoff flow, or homeschool organizer records days/hours and reviews records | Cohort, consented pilot ID, timestamp, workflow type; no record contents |
| Week-two return | Relevant workflow used on days 8–14 after admission | Pilot ID, date window and yes/no/unknown; a login alone does not prove workflow use |
| Explicit paid choice | Confirmed Keep intent plus successful provider completion/payment when due | Consent and price/date receipt, provider result and same-household check; a checkbox, card attachment or feedback extension alone is not payment |

Do not join anonymous browser telemetry to household/payment identities. Use separately consented pilot tracking or private self-report, label missing evidence as unknown, and suppress published cohorts smaller than five under the existing measurement policy. Do not publish individual health/school usage.

Keep the homeschool SEO experiment running independently. After the two-week pilot and subsequent paid choices, compare repeated workflow use and actual paid decisions by cohort. Ten applicants, demo views or positive feedback alone do not establish that the next marketing push should lead with caregiving.
