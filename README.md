> **Native integrations update:** See [INTEGRATIONS-SETUP.md](INTEGRATIONS-SETUP.md) for central OAuth registration, the optional authenticated multi-recruiter host, and verified connection controls. The previous relay remains a legacy compatibility transport; Outlook and Gmail no longer require it.

# Recruiting Flow 2.0 consolidated Mac edition
Single-operator local recruiting application for Apple Silicon/macOS 15+. Preserves V4 orbital interface, workspaces and guarded outreach controls. New installs are empty. Existing data is retained and can be cleaned through Intelligence > Data management.

## Start / install
Use the packaged Recruiting Flow.app; no system Node or npm required. Existing installations should be quit before upgrading. Installer backs up the prior app bundle and does not touch Application Support. The app uses a private local database at ~/Library/Application Support/Recruiting Flow, a per-launch session token, local-only server, and AES-GCM encrypted credential files with owner-only permissions. These are not a multi-user or enterprise security boundary.

## Connect
Intelligence > Connect your workspace. Preferred: import the inactive, isolated read-only gateway in n8n/recruiting-flow-gateway.json on your own n8n server; configure credentials on the server, not in exported JSON. See GATEWAY-SETUP.md. Normal desktop connection requires gateway URL and the separately configured header-auth secret. Gateway snapshots are bounded and intentionally cannot authorize live sending. No registration or credentials were provisioned or tested against live accounts.
Direct fallback: existing approved Microsoft public-client registration, tenant organizations, device login (mailbox detected if blank), automatic token refresh. GHL private integration token, location, pipeline discovery. Calendly token, event discovery, booking sync. n8n API metadata and execution history. ChatGPT tokens cannot transfer. Actual OAuth app registration, admin consent and provider scopes remain external dependencies. No provider secret is included.

## Workspaces
Discover: authorized directory extraction, CSV imports, PDF/DOC/DOCX/RTF/text resume extraction (Mac PDFKit and textutil, scanned PDFs require OCR), candidate profile, contact/license fields, manual NMLS source/verification, rule-based evidence score, tags/custom fields, history, saved searches, bulk archive/restore/suppress/stage, exact duplicate review/merge. Review extracted info before saving.
Engage: V4 saved sequences and local personalization, simulation, separate explicitly approved live plan snapshots; caps, business hours, suppression, booking/reply checks, uncertain sends disarm. Direct verified providers only.
Connect: matched Outlook recent inbox items, local classifier and suggested drafts (not auto-sent).
Convert: local pipeline, approved GHL contact/opportunity previews and writes, Calendly booking read sync. No silent live CRM write.
Intelligence: daily briefing, source/stage/market/company breakdown, scenario revenue estimate from reported production with evidence, global search, manual competitor evidence log, worker health/errors and n8n execution metadata. Backup/export/restore and demo cleanup. Automatic daily local JSON backups, 14 retained, directory backups inside Application Support. Backups store candidate records and histories, not tokens; treat as sensitive. Restore disables dispatch and retains current suppression and accepted/uncertain send history.
 
## Verification limitations
This is a consolidated local MVP—not a verified production service. Live credentials are not carried into the distribution; no deployment, production workflow changes, external write, or outreach took place. Directory extraction remains permission-based; LinkedIn applicant exports may be imported via CSV, not bypassed or scraped. NMLS is manually verified, no licensed production data source configured. Local intelligence is rules, not a paid LLM. The n8n gateway is a structurally checked read-only template, not installed/running on production, and only bounded Outlook/GHL snapshots are integrated. Calendly gateway event-discovery templates included but direct polling required for bookings. 24/7 execution, automated competitor research, auto-update server, email deliverability monitoring beyond matched replies, production roles/authentication and compliance review remain outstanding. The app/worker stops when Mac app quits. Live dispatch requires all direct provider syncs and typed approval. Do not expose localhost or use as multi-user cloud service.

## Source
npm ci; npm test; npm run build; desktop/build-mac.sh /path/to/new/Recruiting\ Flow.app (Mac arm64, Node 22.13+ / 26 tested, Swift tools).
Desktop smoke: node desktop/smoke.mjs "/path/to/app/Contents/Resources/engine" "/path/to/app/Contents/Resources/runtime/node" /path/to/test-parent

## Recruiting Flow 2.1 — optional CRM and applicant operations
Open **Operate**. New workspaces use native CRM/manual calendar by default; existing workspaces preserve their previous required-provider policy until you explicitly change it. Outlook remains mandatory for actual sending. Switching policy disarms sending and cancels active plans. Local mode requires manual entry of external opt-outs and bookings. Do not use an optional CRM as an unsynchronized source of suppression data.

Jobs tracks your own LinkedIn job postings, authorized CSV data, reviewed bulk resume extraction, screening decisions, spending and applicant/hire costs. Outlook sync can flag likely LinkedIn applicant notification emails without trusting the sender identity or creating candidate records. Notifications are review items; the app does not log into LinkedIn or download profiles. Standard LinkedIn Jobs does not provide bulk profile exports.

Drips contains 12 editable draft templates (73 messages), with move up/down controls in Engage. The existing live eligibility and approval gates remain unchanged, including terminal pipeline stage restrictions: interview/offer templates are drafts for manual use, not automatically eligible for sending. Automation rules create local tasks when applicants are imported; they never send emails or alter n8n workflows.

Native CRM and optional GHL are operational local/adapter choices. For any other CRM, export CSV from Operate; no specific third-party API connector is implemented. Developers can extend requiredSync and provider-ops, implement authenticated readers and explicitly map suppressions before enabling a new external CRM as a live prerequisite.

Model Match is manual aggregate research and a manually recorded included-credit ledger only. No API, MCP, scraping, data purchases or paid enrichments. Review your specific agreement and product permissions. Disable spending beyond cycle and auto-purchase in Model Match itself before considering any future API access. Market Insights data must not be used for employment screening or recruiting solicitation.

## 2.2 — Outlook outreach
Open **Outreach** to configure and verify sending, review applicants or cold contacts, monitor campaign history, export a CSV, and pause the system. Follow the new OUTLOOK-START-HERE.md guide. The existing gateway remains read-only. The dedicated n8n Outlook relay requires four header-authenticated endpoints and the same authorized Outlook credential for every Graph node. No external setup happens automatically. Direct Microsoft sign-in remains available. The Mac must stay awake and the app open for local scheduling. Live arming starts disabled on every launch. The standalone browser fallback shares the same SQLite data and asks for a private session code.
