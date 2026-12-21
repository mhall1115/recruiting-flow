# Recruiting Flow — native integrations verification

**Date:** December 21, 2026 (Central Time)
**Base:** existing `mhall1115/recruiting-flow` main at `b7f7594ca1c1886249a06b8cf39aa9598ba79eeb`.
**Scope:** existing app updated in place on a review branch. No live deployment, production database mutation, provider consent, recruiting email, SMS, paid API call, or subscription change was performed.

## Outcome

The production Next.js build compiled successfully. The original visual identity, screens, SQLite workspace, candidate/sequence data structures, drafting engine and separate live dispatch approvals remain. Native integration secrets are stored in a distinct authenticated-encrypted SQLite table, not in workspace JSON or ordinary exports. Legacy credentials remain compatible until replaced or disconnected; n8n is no longer required for Outlook or Gmail. Hosted mode is optional and isolates each recruiter's workspace and credentials by authenticated account; existing owner data may be adopted explicitly without rebuilding the database.

**Important distinction:** provider-specific code paths were tested with deterministic, local HTTP response fixtures. The app performs actual HTTPS OAuth/token/API calls in production; there is no simulated connection mode or fake connected status. No real provider OAuth client registrations or account consent were available in this environment, so no provider is represented as live-connected.

| Integration | Implemented / code-path verification | Live-account requirement or limitation |
|---|---|---|
| Outlook | Authorization-code + PKCE, delegated Graph scopes, verified mailbox identity and inbox read, automatic refresh, native HTML send payload, existing inbox/Sent Items reconciliation and sequence guards. | Register Microsoft web application with central redirect URI; tenant/account consent. A provider-controlled read-only acceptance test remains. |
| Gmail | Authorization-code + PKCE + offline access; Gmail profile verification; rotating refresh token handling; Gmail read interface, HTML MIME send, reply detection, sent-copy tracking, optional active sender selection. | Register Google OAuth web client and enable Gmail API; restricted-scope policy/verification requirements may apply. Test exact mailbox and provider acceptance after consent. |
| GoHighLevel | Marketplace authorization-code + state, location token, read-only location and pipeline verification, automatic refresh, pipeline selection and reuse of existing approval-gated CRM operations. | Dedicated Marketplace app, installed as a sub-account app with matching scopes and redirect. Agency/company token not supported by this flow. |
| Calendly | Authorization-code + mandatory PKCE and server Basic auth, profile/event-type/scheduled-event read verification, refresh and selected-event polling. | Configure Calendly production OAuth app and read scopes; actual subscription entitlements must be verified. Only polling is added; no new webhook subscription required. |
| n8n | Server URL + API key setup, real read-only workflow-list validation before persistence, test/reconnect/disconnect and execution metadata sync. | API must be enabled and key authorized; hosted administrator allowlists server origin. n8n has no automatic API-key refresh. No n8n workflow created, modified or executed. |
| LinkedIn | Preserved authorized CSV/resume and job-applicant intake; route to application intake in Connections. | Direct applicant API is partner-gated; no scraping or standard-login impersonation. No partner entitlement established. |
| Model Match | Permitted CSV research-only import, restricted source tagging, existing aggregate research/balance record. | OAuth is officially documented but user subscription, approved client authorization and credit usage are unverified; no direct API/OAuth activation or paid calls. |

### Security and safety behavior

- Provider credentials and developer secrets never appear in frontend metadata. OAuth URLs contain the public client ID as required by OAuth, not the client secret.
- Cryptographically random, short-lived one-use OAuth state, PKCE where supported, fixed server-configured callback URLs, verified identities and required delegated scope checks.
- Encrypted token and n8n-key records, AES-256-GCM with record binding, private server-side key, restricted file permissions. Refresh coordination uses a generation/lease to avoid concurrent rotation and prevent stale refresh results from reviving disconnected records.
- A change in integration or sending mailbox stops live dispatch, invalidates prior self-test approval, and cancels pending/queued live plans; existing safety behavior intentionally retained.
- Local disconnect masks/clears the local saved connection. Provider-side consent is deliberately not revoked automatically, since a grant could be shared with another installation. Revoke in provider account settings if needed.
- Hosted sessions are signed, HttpOnly, Secure and SameSite=Lax; recruiter identities derive from server-provisioned registry, not request-supplied account IDs. Admin status view returns provider health and last-sync, not tokens or candidate/message contents. New recruiter workspaces are independent, not a shared candidate database.
- Emails remain separately gated by verified transport, reviewer-approved recipients/templates/sequence, self-test receipt confirmation, fresh required sync, background worker, opt-outs, send cap and live arming. Connection tests are read-only.
- Optional HTML templates support basic formatting and HTTPS links; candidate values and footer are escaped. Arbitrary HTML scripts, style attributes, images and embedded content are intentionally unsupported. The campaign preview shows the approved source; no untrusted markup is rendered into the app.

## Test results

| Check | Result |
|---|---|
| `npm test` | PASS — 62 tests; 0 failures. Existing 48 regression cases plus 14 new OAuth/hosted/HTML cases. |
| `npm run build` | PASS — Next.js production bundle, all existing routes preserved and native callback route compiled. |
| `node tests/hosted-smoke.mjs` | PASS — launched two isolated application/worker processes, separate candidate imports, signed login cookies, admin-only health, same-origin rejection, missing configuration rejection, Outlook authorization URL, cross-recruiter callback rejection, canceled consent never connected. No provider requests. |
| `node tests/connections-browser.mjs` | PASS — real headless Chromium; Connections screen, correct unconfigured status, disabled unregistered OAuth buttons, n8n URL/key form, navigation to existing Intelligence screen, no browser errors. No provider requests. Final screenshot visually inspected. |
| `git diff --check` | PASS — no whitespace errors. |

The HTML and OAuth unit tests exercise direct Graph and Gmail payloads through injected test fetchers only. Real send acceptance, inbox reply handling in a user's mailbox, exact live GHL pipeline/Calendly event responses, n8n server authorization, provider token renewal and any webhook are not certified until authorized provider sessions are tested. Local fixtures are deliberately not production connections.

## Required before production

1. Follow [INTEGRATIONS-SETUP.md](INTEGRATIONS-SETUP.md). Register the four OAuth apps once, configure centrally managed environment variables and choose an existing HTTPS endpoint.
2. Use a staging server, provision a recruiter and administrator, set a protected data root/account store and secrets, confirm a supported hosting plan. This branch adds a small-team gateway, not enterprise SSO/MFA, horizontal scaling or a full account lifecycle system. Existing local desktop wrapper source was changed to open official authorization in the system browser; macOS packaging/signing was not possible here.
3. Test actual user consent and read-only provider probes in controlled accounts. For Gmail, assess restricted-scope verification/security assessment requirements; for GHL, confirm approved sub-account app target and current scopes; for Calendly and Model Match, confirm subscription permissions. Keep the software's live sending controls off during acceptance tests.
4. Adopt the existing owner database only after an offline backup and shutdown of any original local worker. No existing production database was accessed or migrated in this review.

**No live outreach or costs incurred.** The work is ready for source review and staging, not a claim that the real accounts are already connected.
