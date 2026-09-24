# Production deployment

## Issue

The complete selector, Pardus and Simple need to deploy together after a successful master build. Dashboard credentials and analytics exclusions also depend on private production settings. Previously, CI replaced `shared/backend.env` before validating/activating the artifact; a failed deployment could therefore leave the old application using new configuration. Application rollback restored only the release link.

## Changes

Pushes to `master`, including merged PRs, build and deploy automatically. PRs targeting master only build. Manual workflow dispatch deploys only when the selected ref is master. The production environment allows master and currently has no reviewer approval gate. GitHub secrets are `SSH_PASSWORD`, `SSH_KNOWN_HOSTS`, `HOSTING_API_TOKEN`, and `BACKEND_ENV`. Provision secrets through stdin or the API; never commit them. Keep SSH host keys pinned to the existing verified keys.

The workflow installs frozen dependencies in `html`, `html/pardus`, `html/simple` and `deployment/runtime`, runs `pnpm build` from `html`, and packages static output, the runtime, dashboard and tracking manifest. The source is this independent repository, not `tunca.development`. Vite's local case editor and its filesystem-write endpoints are excluded from production. Raw Pardus case JSON is removed after the build.

CI uploads an immutable commit-named artifact and stages private configuration at `deploy-incoming/<commit>.backend.env` with mode 600. Activation holds the existing deployment lock, verifies the checksum and artifact, validates the new dashboard keys, canonical production origin and explicit analytics booleans, and rejects changing an existing production encryption key. It saves the previous release pointer plus a mode-600 environment snapshot in `deploy-state/<commit>.static-previous.env` before replacing active configuration and switching `www/current`.

Activation errors after the snapshot trigger restoration of both configuration and release. After successful activation, CI reloads managed Tunca host `3417442` and compares the deployed revision with the workflow commit. If reload or revision confirmation fails, CI restores both the previous environment and release and reloads the application again. Existing snapshots are retained. Reusing a commit with different configuration is rejected; use a new commit. Abrupt process termination such as SIGKILL or machine failure can still require manual recovery: the two filesystem switches are not one atomic transaction.

## Production settings and proxy verification

As of 2026-09-22, GitHub's `BACKEND_ENV` contains the local owner's `DASHBOARD_SLUG`, `DASHBOARD_ADMIN_USER` and `DASHBOARD_ADMIN_PASS`, while preserving the deployed production encryption key and all unrelated production settings. It also sets `ANALYTICS_ENABLED=true` and `ANALYTICS_TRUST_LOOPBACK_PROXY=true`. The running production env is intentionally unchanged until the next deployment; local databases, OAuth state and encryption keys are never copied to production.

The live Tunca process was inspected read-only and binds to the provider's assigned `127.1.10.68:3000`. This observed address is not hardcoded into the application: continue using provider `HOSTNAME` and `PORT`. The provider documents loopback HTTP proxying with the visitor's address in `X-REAL-IP`: https://www.ukraine.com.ua/wiki/hosting/web-servers/proxying/. Analytics accepts that header only when the socket peer is loopback and explicit proxy trust is enabled. Invalid/missing addresses fail closed. This verification used runtime configuration and provider documentation, not a live diagnostic request or a header-spoofing test.

Analytics excludes localhost, local hostnames, loopback clients and the initial owner-IP rule. It stores daily aggregate counts and hashed exact-IP rules, not visitor histories or full IP addresses. Web-server access logs are separate. Browser/functional acceptance remains owner-led.

## Reasons

Staging configuration separately prevents a failed artifact check from changing the active environment. Saving it under the same deployment lock as the release pointer makes both parts recoverable together. Encryption-key continuity preserves access to existing encrypted OAuth tokens and hashed exclusion rules. Explicit proxy trust lets analytics match real visitor IPs without trusting headers from arbitrary direct connections.

Separate PR and deployment jobs prevent PR builds from receiving production deployment secrets. Immutable artifacts preserve the hosting integration without a Next.js production runtime. Retaining the production data directory outside releases keeps SQLite and OAuth state independent of code activation. Never synchronize databases between environments.

## Rollback and acceptance

For deployments created by the updated workflow, run `deployment/activate-release.sh rollback <failed-commit>` over the authorized Citymody SSH connection, then reload Tunca using `deployment/reload-hosting.py` with the token loaded privately. The rollback script reports `rollback-completed` or `nothing-to-rollback`; it refuses to replace an unrelated active release or restore without the required environment snapshot. Legacy releases created before environment snapshots require separately reviewed manual recovery; do not assume this new script can safely roll them back.

Application validation is `pnpm build` in `html/`. CI confirms the release marker and hosting reload acknowledgement; it deliberately does not probe routes or perform browser acceptance. The owner verifies selector, localization, deep links, dashboard login, analytics exclusions and form behavior. Build success does not prove live rollback or browser correctness. The readiness change has not been pushed or exercised on production.

The old `tuncadev/pardus-solutions` production workflow targets this same domain and was verified disabled. Keep it disabled while this repository owns deployments. The historical one-time bootstrap is not part of CI and must not be repeated: it archived the prior site outside the Tunca root. Do not touch sibling sites, reset the hosting account or synchronize databases during deployment.


## Disposable WordPress demos

The deployment repository currently configured and verified is
`git@github-tuncadev:tuncadev/tunca.site-clean.git`. The public site remains tunca.site.
The release also packages the demo worker, provider database adapter, PHP gateway
and cleanup command under `demos/`. Production uses `https://demo.tunca.site` and
an independently curated production blueprint. See `demos/README.md` for the
separate host configuration and `blueprint/README.md` for scoped content publication.
The normal release never packages the local WordPress tree, users, databases or
local demo instances. Persistent demo directories and backend data remain outside
releases. The production hosting token is private backend configuration only.
