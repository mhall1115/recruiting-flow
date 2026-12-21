# Recruiting Flow — centrally managed integrations

## What the recruiter does

1. Sign in to Recruiting Flow, then open **Connections**.
2. Click **Connect** next to Outlook, Gmail, GoHighLevel or Calendly. Authorize the official provider page. Recruiting Flow verifies identity and read access before displaying Connected.
3. For GHL or Calendly select the recruiting pipeline or interview event type if not automatically identified. For email, select **Use for sending** if both mailboxes are linked.
4. **Test connection** is read-only. **Sync now** reads data and updates the local workspace. The existing separate self-test sends exactly one message to the active mailbox, only with explicit confirmation. Live recruiting sequences remain paused until the original recipient review, approval, received-self-test and live-arm requirements are satisfied.
5. To change an account, use **Reconnect**; **Disconnect** removes the local OAuth/API-key record and prevents fallback to older saved credentials. Provider-side consent can be removed separately through the provider's account/app settings. This intentionally avoids revoking a provider grant shared with another installation or recruiter.

n8n is optional. Enter a self-hosted instance HTTPS URL and API key; the app verifies a read-only workflow listing before saving the encrypted key. Hosted operators approve its origin in advance. LinkedIn and Model Match have permitted import paths; they are not shown as connected accounts. Model Match imported contacts are tagged and excluded from automated outreach pending review of permitted use.

## Administrator: one-time provider registration

Recruiters never create applications or copy OAuth secrets. Register Recruiting Flow with each provider using the **same fixed HTTPS base URL** (for example, `https://recruiting.yourcompany.example`). Do not use or modify an existing n8n OAuth client unless its owner explicitly approves and the provider permits it. Register a dedicated Recruiting Flow application.

| Provider | Redirect URL (append to your base URL) | Permissions / settings |
|---|---|---|
| Microsoft Graph | `/api/oauth/outlook/callback` | Web application, authorization code / PKCE. Delegated `User.Read Mail.Read Mail.Send offline_access`. Choose supported account types matching the tenant setting; administrator consent may be required. |
| Gmail | `/api/oauth/gmail/callback` | Enable Gmail API. Web application OAuth client, consent screen, offline access. `https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send`. Restricted scope verification/security assessment may be required for public external apps; internal Workspace rules differ. |
| GoHighLevel | `/api/oauth/ghl/callback` | Marketplace app with sub-account (Location) installation; configure dedicated app version and supported distribution, scope set: `locations.readonly contacts.readonly contacts.write opportunities.readonly opportunities.write users.readonly`. This app uses OAuth state and validates the selected location; company/agency tokens are rejected. Do not enable paid plans or bulk installs for testing. |
| Calendly | `/api/oauth/calendly/callback` | Web application OAuth client; production redirect HTTPS; PKCE S256. In Calendly Developer settings enable `users:read event_types:read scheduled_events:read`. Real availability depends on plan and permissions. Polling avoids manual webhook setup. |

The application cannot register these applications or receive provider consent without access to each developer account. Scope, redirect and client-secret setup belongs to the administrator. No paid provider products are enabled here.

Official references: [Microsoft OAuth](https://learn.microsoft.com/entra/identity-platform/v2-oauth2-auth-code-flow), [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [Gmail scopes and verification](https://developers.google.com/workspace/gmail/api/auth/scopes), [HighLevel OAuth](https://marketplace.gohighlevel.com/docs/Authorization/OAuth2.0/), [HighLevel token endpoint](https://marketplace.gohighlevel.com/docs/ghl/oauth/get-access-token/), [Calendly OAuth](https://developer.calendly.com/docs/authentication/creating-an-oauth-app), [Calendly scopes](https://developer.calendly.com/docs/authentication/scopes), [LinkedIn Talent API approvals](https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview), [Model Match developer documentation](https://docs.modelmatch.com/developers).

## Hosted multi-recruiter deployment (recommended for central OAuth)

Existing local deployments are not changed automatically. Hosted mode runs the existing app + worker in separate loopback-only processes, one SQLite database per recruiter. A role-aware HTTPS gateway authenticates users and routes only to their workspace. It does not merge recruiter candidate databases. Administrators can view provider health/last-sync for running workspaces at `/admin/integrations` from Connections. Inactive workspaces show offline rather than invented health. This is a small-team deployment design, not a horizontally scaled enterprise SSO service.

Prerequisites: Node 24, a server with an existing TLS reverse proxy, a stable domain, enough RAM for one Next.js/worker pair per active recruiter, protected data paths and a backup. Use a staging environment first. Do not expose backend ports, the local desktop server, the database, or the gateway without TLS. Restrict access at the network layer while validating. Consider centralized SSO/MFA and external session/rate-limit infrastructure before a wider production rollout.

On the **server only**, create an administrator-managed secret file `.env.local` (mode 0600, ignored by Git) or configure the same values in the service's secret manager. Do not place secrets in NEXT_PUBLIC variables, HTML, desktop installers or Git.

```dotenv
FLOW_OAUTH_ORIGIN=https://recruiting.yourcompany.example
FLOW_MICROSOFT_TENANT=common
FLOW_MICROSOFT_CLIENT_ID=
FLOW_MICROSOFT_CLIENT_SECRET=
FLOW_GOOGLE_CLIENT_ID=
FLOW_GOOGLE_CLIENT_SECRET=
FLOW_GHL_CLIENT_ID=
FLOW_GHL_CLIENT_SECRET=
FLOW_CALENDLY_CLIENT_ID=
FLOW_CALENDLY_CLIENT_SECRET=

FLOW_DATA_ROOT=/secure/recruiting-flow/recruiters
FLOW_ACCOUNTS_FILE=/secure/recruiting-flow/accounts.json
FLOW_SESSION_KEY=REPLACE_WITH_RANDOM_43_OR_MORE_CHARACTER_SECRET
FLOW_GATEWAY_PORT=4318
FLOW_N8N_ALLOWED_ORIGINS=https://your-approved-n8n-instance.example
# Optional for fresh hosted installations only: 32 random bytes base64url.
# FLOW_INTEGRATION_MASTER_KEY=
# Existing native connection records encrypted with a local key cannot be
# opened by changing this setting without an explicit re-encryption migration.
# Existing owner database adoption: exact provisioned UUID and existing data dir.
# FLOW_LEGACY_OWNER_ID=
# FLOW_LEGACY_DATA_DIR=
```

Generate secrets with a secure random generator, e.g. `openssl rand -base64 32`. Never reuse the session key as an integration encryption key. Keep the encryption key stable and back it up securely. Without a central master key, each existing/workspace native integration table is encrypted using a local 0600 key in the private data directory; the database backup alone cannot decrypt it. Protect the entire filesystem and keys from other users; server OS administrators have privileged access.

Provision accounts (server-side only; the command returns a generated password once, deliver it privately; don't record command output in deployment logs):

```bash
npm ci
npm run build
node --env-file-if-exists=.env.local hosting/provision.mjs owner@example.com admin
node --env-file-if-exists=.env.local hosting/provision.mjs recruiter@example.com recruiter
./hosting/start.sh
```

To adopt your existing database, first take an offline backup (including its private credential files and keys) and stop its original desktop/worker. Set `FLOW_LEGACY_OWNER_ID` to the exact UUID produced by provisioning and `FLOW_LEGACY_DATA_DIR` to the existing data directory. Back up first; never have a desktop instance and hosted process operate on the same SQLite database concurrently. The hosted mode uses the existing database rather than rebuilding it, and opens other recruiters' databases under their stable user UUID. A restart disarms live outreach intentionally.

Configure your existing reverse proxy to forward HTTPS requests for the selected domain to `http://127.0.0.1:4318`, preserving the original Host. Use TLS, secure cookies, and turn off access logging of OAuth callback query strings (codes/state are sensitive). For example, inside an existing Nginx HTTPS virtual host:

```nginx
location / {
  proxy_pass http://127.0.0.1:4318;
  proxy_set_header Host $http_host;
  proxy_http_version 1.1;
}
location ~ ^/api/oauth/(outlook|gmail|ghl|calendly)/callback$ {
  access_log off;
  proxy_pass http://127.0.0.1:4318;
  proxy_set_header Host $http_host;
  proxy_http_version 1.1;
}
```

Keep the account registry outside served directories and mode 0600. Provision accounts serially. Removing a registry entry prevents subsequent access, but must also be paired with stopping its active worker/instance and revoking provider grants; full account lifecycle/SSO is not built into this small-team gateway. Login sessions expire in eight hours; logout invalidates the session in the running gateway. Shared reverse-proxy IP login rate limiting is conservative. Use process supervision for production and review security settings before exposure.

## Local desktop mode

Existing local data and manual/relay credentials remain readable for backward compatibility until a provider is reconnected. Native desktop development requires centrally supplied server environment credentials and a registered loopback callback; set a stable `FLOW_DESKTOP_PORT` and matching `FLOW_OAUTH_ORIGIN` for providers that allow it. The embedded app opens official authorization in the system browser; after completion the desktop connection list polls and updates. Providers that require production HTTPS (notably Calendly) should use hosted mode. Do not distribute client secrets in a desktop installer. The native macOS wrapper source was updated, but the macOS app was not built on the Linux test environment.

## Read-only acceptance checklist after registration

Use an authorized test account, not production recruiters or candidate data. Click Connect, approve provider consent, verify account name + status, choose a pipeline/event type only if necessary, click Test connection and use Sync now on a controlled mailbox/location. Verify reconnect and disconnect, then repeat. For Gmail, review the OAuth restricted-scope approval status and do not use a public production app until requirements are satisfied. For GHL, confirm the correct Marketplace installation and that the location is accessible. No self-test or live outreach is necessary to validate read authorization. A live send test, if later explicitly approved, must target only the connected recruiter's own mailbox.
