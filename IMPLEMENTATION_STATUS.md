# Recruiting Flow 2.0 — verification report
Build date: 2026-12-16. This is a consolidated release from the local V4 project, not a redesign or a certified full production service.

## Verified in this build
- 27/27 automated tests (19 original regression plus eight new functional tests).
- Next.js optimized production build completed with all routes, including resume and workspace.
- Apple Silicon native Swift/AppKit/WebKit wrapper compiled, PDFKit helper compiled; bundled Node version 26.15.0. Ad-hoc code signature checked.
- Packaged engine smoke test: launch, desktop session auth, unauthenticated rejection, cross-origin rejection, background worker heartbeat, fresh empty workspace, CSV import, optional demo load/removal, backup route, text resume route, persistence across restart, outreach disarmed.
- Actual generated PDF and DOCX fixtures parsed with native PDFKit and textutil, NMLS/email extracted. No OCR tested.
- n8n gateway structural test: explicitly inactive, unique IDs, valid edges, Header Auth on Webhooks, fixed HTTPS GET on HTTP request nodes, no credential bindings. Mock transport identity and read-only snapshot tests passed.
- Native executable --version succeeded. Actual graphical launch attempted via LaunchServices; denied with kLSNoExecutableErr (-10827) in restricted build environment despite executable and signature verified. Interactive rendering, native dialog and download tests remain unverified. Test first launch on your Mac.

## Implemented but not live validated
- Existing V4 direct Outlook Graph device code, refresh, sendMail adapter guarded by mailbox identity, explicit approved recipient/message snapshots, opt-out, business hours, daily caps and complete fresh direct sync. No outreach activated or tested live. Reply drafts local only.
- Existing GHL read synchronization and explicit one-record write preview/approval. Added pipeline discovery; no live mutation. Actual org/location token and permissions required, stage mapping not fully automated.
- Existing Calendly read sync and signed webhook receiver; added event-type discovery. Public webhook deployment/subscription not done. Local cancellation does not cancel real Calendly appointments.
- Dedicated n8n read-only gateway workflow template using server-bound existing credential nodes. Desktop gateway connection and Outlook/GHL limited snapshots implemented; direct credentials not transferred or inspected. Gateway does not dispatch, remote automation not deployed. Calendly gateway templates for profile and event discovery only; direct integration needed for bookings.
- New workspace UI: optional demo, backups, candidate profiles/notes/custom fields/tags, evidence scoring, duplicate review/merge, bulk actions, saved searches, resume import, local NMLS manual-review evidence, global search, daily report, manual competitor evidence, simple production scenario. UI compiled but not visually exercised in native app. Daily backup 14 private local copies.
- Credentials AES-GCM encrypted with local key and owner-only files; session boundary local only. No enterprise role-based access or Keychain integration. Native file picker and download delegate compiled but not interactively tested.

## Still outstanding
- Actual one-click login across all services: requires one-time authorized registration or separately imported and credential-bound n8n workflow. No third-party credentials were created. Microsoft device-code fallback still needs approved application client ID if no n8n reuse. GHL/Calendly OAuth registration not implemented.
- 24/7 hosted scheduler and bidirectional gateway writes/workflow controls beyond isolated read health/control: require authorized server setup and further validation. Local app stops on quit.
- Live scraping limited to permitted structured directory data; LinkedIn applicant CSV export/import only, no scraping of restricted services. No paid enrichment, automated NMLS lookup, licensed production data, full bounce/deliverability tracking, AI language model, auto competitor feed, retention tracking, multi-user roles, complete audit enforcement, remote updates, automated crash restart, factory reset deleting credentials, or production hardening. No extra paid costs.
- App is ad-hoc signed (not Developer ID signed or notarized); macOS may require standard user approval. No production live outreach or CRM edits, no external workflow activation.
 
Install test: quit existing version, extract archive, run Install Recruiting Flow.command or drag .app into Applications (preserve existing app backup). Open app, Intelligence > Data management > Remove demo data if needed, and review integration setup. Verify credentials in read-only mode before any pilot.

## 2.1 additions
- Persistent native workflow operations with job records, applicant reviews, notification intake, authorized CSV and reviewed resume ingestion.
- 12 campaign drafts (73 messages); sequence reorder and strict live safety unchanged.
- Optional CRM/calendar policy and manual confirmed bookings; active plans canceled upon mode changes.
- Market Match aggregate-only manual research and included-credit observation: API calls disabled.
- Generic external CRM manual CSV handoff, not automatic connector. No production connectors or outreach activated.
- New native unit tests cover deduplication, task idempotency, acquisition boundaries, credit bounds, policy migration, booking and backups.
