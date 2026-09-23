# Personal Upwork backend

## Issue

The portfolio was static and had no OAuth callback, private dashboard, saved searches or notification storage. Upwork API registration needs a callback before credentials can be issued.

## Changes and reasons

The existing Node service now handles `/<DASHBOARD_SLUG>` (default `/dashboard`), `/api/dashboard/*`, and `/api/upwork/*` before static files. The public callback is `https://www.tunca.site/api/upwork/callback`. A direct visit explains the integration; it never claims that authorization succeeded. OAuth requires configured credentials, authenticated initiation, a browser-bound one-time state with a ten-minute expiry, and PKCE. Token exchange and refresh run on the server; AES-256-GCM encrypts stored tokens. Responses expose neither tokens nor authorization codes.

The owner dashboard uses HTTPS HTTP Basic authentication with a generated high-entropy password. The browser presents its sign-in prompt; username and password are in the local root `.env`. Close the browser session when finished on a shared computer. Mutations require same-origin JSON requests. Pages and API responses are private/no-store/noindex, and dynamic content uses text rendering rather than HTML interpolation.

SQLite uses Node's built-in `node:sqlite` module. It stores saved searches, matches, notifications, drafts and encrypted OAuth tokens under `/home/citymody/tunca.site/shared/backend`. Neither database nor credentials are part of the release archive. No environment-to-environment database copying is involved.

## Configuration

Root `.env` is ignored and mode 600. Set `SMTP_PASSWORD`, `UPWORK_CLIENT_ID`, and `UPWORK_CLIENT_SECRET` there. SMTP defaults to `mail.adm.tools:465` with TLS and username/from/recipient `dev@tunca.site`. `UPWORK_TENANT_ID` is optional; an omitted tenant uses Upwork's default organization context. Keep `BACKEND_ENCRYPTION_KEY` stable or saved tokens cannot be decrypted. Set `DASHBOARD_SLUG` to a single URL segment (optional surrounding slashes are accepted; `api`, `simple`, and `pardus` are reserved). Set `DASHBOARD_ADMIN_USER` and a non-empty `DASHBOARD_ADMIN_PASS`; use a strong, unique password. The new credential keys take precedence over legacy `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD`, which remain migration fallbacks when the new keys are absent. An explicitly empty new credential disables sign-in. Dashboard assets, OAuth return links and notification links follow the configured slug; API paths and the OAuth callback remain unchanged. Restart the service after changing these values.

After credentials change, transfer `.env` securely through stdin to GitHub repository secret `BACKEND_ENV`, then run the production workflow. The deployment atomically writes this secret to `shared/backend.env`; the launcher loads it on restart. Do not paste the file or secrets into chat, shell arguments, logs, or commits. Editing local `.env` alone does not update the live server.

For local backend execution, use `BACKEND_ENV_FILE` to select that file and `BACKEND_DATA_DIR` to select an ignored local directory; use an HTTPS local origin if exercising secure OAuth cookies. No credentials or database synchronization is automatic.

## Search and notification behavior

Saved searches start paused, with intervals between 30 minutes and 24 hours. A one-minute scheduler checks only enabled searches when Upwork is configured and connected. The first successful check establishes a baseline without alerting on all existing jobs. Later previously unseen job IDs generate a dashboard notification and a queued email. Matching the same job in another search does not duplicate the alert.

The adapter uses the documented `marketplaceJobPostingsSearch` query with `searchExpression_eq`, `USER_JOBS_SEARCH`, and recency sorting. It monitors the newest returned results page, not an exhaustive paginated archive; high-volume searches can miss jobs between checks. Live schema/access verification requires the approved API key. Failed searches expose a generic error and back off for the search's interval. Manual checks respect that interval and backoff. A single process prevents overlapping monitor runs; this deployment must not be horizontally replicated without a shared worker lease.

SMTP delivery waits for configured credentials, retries with increasing delays, and stops after five failed attempts. Dashboard notifications survive mail failures. “Sent” means SMTP accepted the message, not verified inbox delivery. There is no test-email action or automatic test message. External API and SMTP error payloads are not returned to the browser or logged with secrets.

## Portfolio scope

Published canonical cases generate private portfolio copy in the release; editable drafts persist separately. Nothing is automatically published to Upwork. Direct profile updates and portfolio publishing require confirmation of supported API operations and approved scopes. Copying a draft remains available without API credentials.

## Validation and remaining acceptance

Follow the owner's build-only policy: `pnpm build` in `html`. CI packages and deploys after that build. Runtime OAuth, job search, SMTP and browser checks require owner acceptance; passing the static build does not validate those integrations. No API calls or notification emails are sent merely by building or deploying with blank Upwork credentials and paused searches.

References: [Upwork API documentation](https://www.upwork.com/developer/documentation/graphql/api/docs/index.html), [Node SQLite](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html), [Nodemailer SMTP](https://nodemailer.com/smtp).

## Local dashboard workspace

The dashboard now uses a sidebar workspace with Overview, Email, Forms, Submissions, Analytics, Upwork and Settings. Appearance uses the owner-selected Maruderm palette, a Light/Dark toggle and a System option in Settings. Preferences persist in browser localStorage; all UI assets are served from the authenticated local application without a CDN.

Existing Upwork searches, notifications, job matches and portfolio drafts remain in the Upwork panel. The overview uses these existing records. Incoming IMAP/POP3, editable SMTP settings, forms, submissions and analytics are planned interfaces with disabled configuration fields or explicit empty states. They do not collect visitor data, connect mailboxes or send messages. Existing configured SMTP notification delivery is unchanged.

Design and browser review take place at https://tunca.local/<DASHBOARD_SLUG>. Do not use external design/preview services or publish local dashboard development without an explicit request.

## Proposal management

`/admin/upwork/proposals` lists proposals; `/admin/upwork/proposals/new` creates one and `/admin/upwork/proposals/<id>` edits it. The fixed admin paths use the existing dashboard credentials and theme. The dashboard sidebar links to the list regardless of `DASHBOARD_SLUG`. The authenticated `/api/dashboard/proposals` API supports list/create and `/<id>` supports read/update, with the same same-origin JSON mutation checks as the dashboard.

Each proposal stores a title, optional Upwork URL or ID, optional offered and approved USD budgets, an accepted checkbox, and an ordered list of full HTTP(S) page URLs. Budgets persist as integer cents; blank amounts remain distinct from zero. Internal UUIDs are separate from Upwork IDs. A new `proposals` table is created in the existing local SQLite database without replacing other data. No Upwork API connection is needed and nothing is submitted to Upwork.

Page URLs have no prescribed page names or fixed row-count limit (requests are bounded to 1 MiB). The intended design address is `/upwork/proposal/<id>/<page>`, with normal URL encoding for special characters. Saving links only records them: design creation is a separate task. Future static pages can use the existing public-file routing and `html/static/upwork/proposal/<id>/` source directory; absent pages continue to return 404. Proposal budgets, references, and acceptance status remain private. These dashboard changes are local until explicitly authorized for publication.

The proposal detail editor also includes a private Proposal letter textarea, saved by the existing Save changes action. Its plain text and line breaks persist in `proposals.proposal_letter`; the additive schema migration gives existing proposals an empty letter. It supports up to 50,000 characters. Requests from an older editor that omit the field preserve the saved letter, while submitting an empty field explicitly clears it. Letters are not exposed on public design pages or submitted to Upwork.
