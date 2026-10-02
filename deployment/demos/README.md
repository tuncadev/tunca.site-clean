# Disposable proposal demos

The proposal editor creates a private share link. Creating or fetching the landing page does not clone WordPress or start expiry. Its browser sends an activation request on first visit; a transactional claim allows that link to provision exactly once. The editor tracks link creation, activation requested, successfully deployed, and expiry independently.

A successful clone starts a 24-hour lifetime. The worker records deployment and expiry together after preparing WordPress; provisioning time does not consume the lifetime. Pending links have no expiry. Repeated visits open the existing demo, and expired, revoked or failed links cannot provision again. The encrypted share token is retained while active so the owner can copy it again; cleanup removes it and credentials, retaining a hashed tombstone and timestamps.

Each instance has a random path, separate directory, database, restricted database account, WordPress salts and temporary editor. Content, blocks, uploads, theme and installed plugins come from the configured same-environment blueprint. Owner users are replaced, posts reassigned, credentials/session metadata and known secret options removed. Source config, mu-plugins, caches, backups and development dependencies are excluded. Only use a curated blueprint: unknown plugin tables can contain sensitive data that generic sanitization cannot identify.

Visitors can edit pages/posts, reusable blocks and raster media. Users, settings, plugin/theme management, executable uploads, code editing, outbound WordPress HTTP, email and scheduled jobs are disabled. The supplied mu-plugin also routes the dashboard through its configured slug. The theme's built assets must already exist in the blueprint.

## Local setup

Requirements: Node, Python 3, WP-CLI, mysql/mysqldump, nginx with auth_request, PHP 8.5 FPM, mkcert and an existing local blueprint. Commands run from the repository root:

```sh
node deployment/demos/configure-local.mjs
node deployment/demos/activate-local.mjs
```

Configuration fills missing `DEMO_*` keys in ignored `.env` using explicitly local `BLUEPRINT_DB_*` credentials. It generates private nginx/FPM/service configuration under ignored `var/demos`. Activation uses the machine credential store for sudo/MySQL administration; it creates the namespace-limited database manager, local TLS/hosts entry, dedicated PHP pool, nginx site and one-minute cleanup timer. It does not modify the blueprint database. Restart `tunca-local.service` after backend or environment changes so the local runtime stages the updated source.

Open a saved proposal in the existing owner dashboard and select **Create demo link**. The landing page provides preparation status, frontend/dashboard links and temporary credentials. Local instances use `https://demos.tunca.local/<instance>/` and `/<instance>/mangojuice/` by default. The owner can revoke a link at any time.

All instance requests, including static files, pass through nginx authorization against the backend's ready state and expiry. PHP additionally checks expiry. Every request constrains PHP filesystem access to that instance and disables process execution; uploads and sessions stay inside its private directory. This is an application/PHP sandbox, not a VM boundary; do not allow visitor-installed code or untrusted blueprint plugins.

The backend sweeps every 30 seconds while running. The independent system timer sweeps every minute, including after a backend restart. Expiry denies access immediately even if physical deletion is delayed. Cleanup removes the directory, database and database user; failures remain visible to the owner and retry with backoff. Interrupted provisioning has a 20-minute lease and is cleaned after it expires. The default limit is five concurrent provisioning/ready/cleanup instances and ten unused links per proposal.

Manual cleanup uses absolute paths:

```sh
node deployment/demos/cleanup.mjs /absolute/project/.env /absolute/backend-data
```

## Configuration and production prerequisites

`.env.example` documents safe placeholders. `DEMO_SOURCE_DB_*` describes the blueprint on that environment; `DEMO_DB_*` describes its independent disposable database service. `DEMO_DB_USER_HOST` is the MySQL account host allowed to connect from PHP, default `localhost`; it is distinct from the database server hostname. Manager permissions must support creating/dropping accounts, inspecting account collisions, and creating/granting only the configured database prefix. Never expose manager credentials to WordPress.

The initial local implementation did not enable production. The Citymody adapter below addresses the production prerequisites:

- Set up `demos.tunca.site` with TLS and equivalent all-request authorization, rewrites and isolated PHP handling. Do not serve assets through an ungated provider shortcut.
- Confirm hosting permits database/user provisioning and per-instance PHP filesystem restrictions. Shared hosting may require a provider-specific provisioning adapter or a dedicated host.
- Install the worker and companion PHP scripts from Git, with WP-CLI/mysql dependencies and a writable private instance root. `DEMO_WORKER` points to the worker packaged with the current application release.
- Configure environment-specific source/database credentials and a fresh gate key. Review the production blueprint's content and installed plugins separately. Ordinary deployment must never import the local database into production.
- Install an independent cleanup schedule using the existing persistent backend data directory and encryption key. Preserve that store across application releases.
- Verify routing, editor restrictions, isolation and expiry on the target host before enabling public links.

## Verification

`node --test deployment/demos/tests/lifecycle.test.cjs` checks delayed activation, concurrent/repeated activation, readiness-based expiry, revocation, failure cleanup and retries. Local integration verification also covers a real clone, login/page save/media access, restricted dashboard/REST endpoints, filesystem/database isolation, executable-upload rejection and expiry cleanup. Run the portfolio build with `pnpm build` in `html/`; visual acceptance belongs to the owner.

## Citymody production adapter

The production origin is **https://demo.tunca.site** (singular), host 3546647,
account 487653, document root `/home/citymody/tunca.site/demo`.
The provider database adapter uses a private hosting token and creates only
`citymody_td<16 hex>` databases with independent accounts. The source remains
`/home/citymody/tunca.site/blueprint` and its dedicated production database.
The token never enters WordPress configuration. Private ownership records allow
cleanup after interrupted provisioning; unknown accounts block deletion.

The Citymody worker invokes WP-CLI explicitly with `/usr/local/php84/bin/php`,
matching the demo host, rather than relying on the managed Node service's PATH.
The account's default `/usr/local/bin/php` is PHP 5.6 and cannot load this WordPress
blueprint. Other environments use `php`; an optional absolute `DEMO_PHP_BINARY`
overrides either default. Missing WP-CLI/PHP, PHP below 8.0, or missing mysqli
produces `wordpress-runtime-failed` without exposing command output or credentials.

Production instances live outside the document root in `shared/demos/instances`.
An Apache rewrite sends every request through the versioned PHP gateway, which
reads the backend's ready/expiry state before serving files or executing PHP.
The provider static-file shortcut must be empty. Disable PHP process execution,
mail and outbound network functions at the host level; the gateway narrows
`open_basedir` to the instance and this request's verified uploaded temporary files.
This remains a curated-code PHP sandbox, not an OS/VM isolation boundary.

The normal release artifact includes `demos/` worker/gateway/cleanup code.
The one-time `install-production.py` is an explicitly scoped configuration
artifact: transfer it with a SHA-256 manifest into a new private staging directory,
then execute only against the empty demo document root. It installs a minimal
entrypoint referring to `www/current/demos/gateway.php` and private paths. Register
independent cleanup with the provider API as described below. Routine code updates
use CI artifacts.
Do not rerun this initializer on an existing setup. Release rollback restores the
versioned gateway/worker and backend environment; initial host configuration and
blueprint publication have separate private backups and need separate recovery.

On 2026-09-24, the owner-created host reported TLS active. Its static bypass was
cleared, and a custom PHP configuration saved and read back with 256 MB memory,
8 MB uploads, 45-second execution, no displayed errors, and disabled outbound
network/process/mail functions. Original provider settings are saved privately in
`tmp/production-demos/hosting-before.json` and `php-before.ini`. The original initializer preserved the previous crontab under
`shared/demos/crontab.before`, but the provider subsequently replaced its direct
crontab entry. Use the provider-managed schedule below.
Application build validation does not establish browser correctness or prove a
successful production clone; owner functional acceptance remains required.

The hosting API `create` request receives only `td<16 hex>`: it rejects
underscores in the supplied suffix and adds `citymody_` itself. The full returned
database/user identity is checked before any password or import operation.
Provisioning failures retain only a fixed diagnostic code (stage/provider action),
never raw database output, passwords or API response bodies.

### Provider-managed cleanup

Citymody regenerates the user crontab, so direct `crontab -` installation does not
persist. Cleanup is registered as provider task **302251**, comment
`Tunca disposable demo cleanup`, every minute, with automatic PHP handling and
email reports disabled. Existing unrelated tasks are preserved. The command is:

```sh
/usr/local/node26/bin/node /home/citymody/tunca.site/www/current/demos/cleanup.mjs /home/citymody/tunca.site/shared/backend.env /home/citymody/tunca.site/shared/backend
```

Use `hosting/crontab/list` and `hosting/crontab/edit` for this owned task. Commands
must be at most 240 characters. Use absolute paths: the provider wraps commands
in another shell, so `$PWD` can expand before an embedded `cd`. Read back the task
and its provider execution status rather than assuming an SSH crontab survives.
