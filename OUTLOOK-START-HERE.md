# Start sending from Outlook — Recruiting Flow 2.2

## Install
Quit any running Recruiting Flow instance. Extract the Mac ZIP. If replacing an existing app, use the installer (backs up the previous bundle). Your workspace lives in ~/Library/Application Support/Recruiting Flow. If macOS will not open the signed-but-not-notarized app, run **Open Recruiting Flow in Browser.command** from the extracted folder instead. This starts the same bundled server and database, asks for a private Terminal session code, and never requires Node to be separately installed. Keep Terminal open. Quit the native app before using browser mode.

## Connect Outlook via existing n8n (preferred if your credential already works)
1. Import **recruiting-flow-outlook-relay.json** as a NEW inactive workflow in your existing n8n. No existing workflows are altered.
2. Bind every Webhook node to a new Header Auth credential with header name X-Recruiting-Secret and a strong random secret. Never share that secret in chat or store it in workflow JSON. Use HTTPS, protect access to this relay, restrict access to trusted clients where possible.
3. Bind all Microsoft Graph HTTP Request nodes to the SAME authorized Microsoft Outlook OAuth2 credential for the intended recruiting mailbox. It needs User.Read, Mail.Read, Mail.Send. If missing, reauthorize the credential in n8n; your Microsoft organization may require admin consent. No existing credential is copied into the app.
4. Inspect the workflow, confirm no auto-retry or external scheduled trigger, then activate only that new workflow. Use the production webhook URL base: https://YOUR-N8N-HOST/webhook/recruiting-flow-outlook (not /webhook-test). Paths are /profile, /inbox, /sent, /send. 
5. In Recruiting Flow → Intelligence → Outlook via n8n, set transport n8n, mailbox, URL and header secret; enter a footer with your real sender identity, business contact details and clear opt-out instructions. Save. Verify relay mailbox. No prospect sends occur.
6. If the relay is unavailable, use Outlook direct in provider setup instead: transport direct, gateway no, approved Entra public-client ID and tenant, mailbox, Mail.Send yes, device sign-in. ChatGPT's authorization cannot be transferred.
7. In Outreach, run Sync Outlook now and confirm complete. Send one explicit self-test to your own configured mailbox; verify it actually arrived, then click I received the test email.
8. Enable background monitoring, select the native CRM/manual calendar policy in Operate if you do not use GHL/Calendly (legacy installs may require both), and resume processing. Policy changes pause and cancel pending plans.

## Applicant and cold campaigns
- Import applicants via Operate → Jobs or authorized candidate CSV in Discover. Cold contacts must come from a permitted, verified professional source, not restricted Model Match records. No LinkedIn scraping or paid enrichment.
- In Outreach, select either Applicant or Cold outreach, review selected people, record the verified source/contact basis and confirm the count. Use selection in Engage.
- Build or install a drip template (Operate → Drips). Edit and save. Preview each personalized email, then approve the exact recipient count. Do not use generic compensation/offer claims unless verified. Actual sends require independent arm control in Intelligence.
- After a reply, unsubscribe, bounce matched to a candidate, or recorded interview, queued follow-ups stop. Historical inbound email can also prevent enrollment; review manually instead of overriding safety.
- The worker processes approved eligible messages during weekday 9am–5pm Central, max 25 per UTC day (initial limit 10). Follow-ups respect actual prior acceptance dates. Use the emergency stop anytime. The local app must stay running and Mac awake. Do not activate conflicting email sequences in GHL or n8n.

## Monitoring
Outreach shows campaign counts, every approved live job, queued/accepted/uncertain/rejected states, Sent Items matches, replies, interviews, delivery notice review, and CSV export. Accepted by Graph (HTTP 202) and Sent Items copies are not proof of recipient delivery. No open tracking pixel is added, no fabricated delivery metrics. Manual replies can be composed via Outlook; app drafts are not automatically sent. An uncertain result is never auto-retried. Resolve using Outlook Sent Items and recipient history before deciding next steps. Provider failures temporarily invalidate sync freshness.

## Relay test contract
The workflow is supplied inactive, structurally checked, and Code node validation tested with local fixtures. n8n was not available locally for real runtime execution; target node versions: Webhook v2, HTTP Request v4.2, Code v2. 
- Profile: POST { "version": 1 } → Microsoft me object; matching mailbox required.
- Inbox/sent: POST { "version": 1, "url": "https://graph.microsoft.com/v1.0/me/messages?..." } (sent path /me/mailFolders/sentitems/messages) → Graph page; invalid hosts rejected before network.
- Send: POST version=1, configured mailbox, stable jobId, one Graph message payload. Workflow reconstructs plain-text payload, verifies OAuth mailbox, and returns matching acceptance ONLY on 202. All calls require dedicated secret header. There is no automatic send retry. The relay itself does not implement durable remote idempotency; do not replay requests manually or create a second worker/instance. Application uses transactional claims and a single local workspace worker; if response is lost the job is Uncertain and the app disarms. A matching Sent Items copy can be inspected manually and does not trigger a resend.
- Real n8n import/credential binding, live read, self-test and delivery are not verified until you do the steps above.
