# Private WordPress blueprint

This is the owner-maintained master for disposable proposal demos. See [demo provisioning](../demos/README.md) for local cloning, proposal links and expiry. The initial installation contains WordPress without a bundled theme, ordinary plugins or an external theme-framework dependency. The one mu-plugin controls dashboard URLs independently of the theme.

The root ignored `.env` supplies `BLUEPRINT_FONTEND_SLUG` (spelling retained intentionally) and `BLUEPRINT_DASHBOARD_URL`. With `blueprint` and `mangojuice`, the local frontend is `https://blueprint.tunca.local/` and dashboard is `https://blueprint.tunca.local/mangojuice/`. Login lives at `/mangojuice/login`. Production uses the same structure on `tunca.site`.

## Local installation

WordPress and its private configuration live in ignored `var/blueprint/wordpress/`. Install your theme into `var/blueprint/wordpress/wp-content/themes/`. Until a theme is installed and activated, WordPress will report a missing theme on the frontend. The dashboard remains available.

`node deployment/blueprint/configure-local.mjs` reads the root `.env`, fills missing blueprint credentials, creates an initial `wp-config.php`, installs the routing mu-plugin, and generates `var/blueprint/nginx.conf`, `hosts` and `htpasswd`. It requires downloaded WordPress core and the existing local PHP 8.5 FPM socket. It does not create databases, install WordPress, install nginx configuration or reload services. Existing route mismatches stop configuration instead of silently replacing WordPress settings. Route changes require coordinated WordPress and nginx reconfiguration and signing in again.

The initial installation used `wp core download --skip-content`, a new dedicated MySQL database/user, and `wp core install --skip-email`. No database was copied from another environment. Credentials are in the root `.env`:

- `BLUEPRINT_HTTP_USER` / `BLUEPRINT_HTTP_PASSWORD`: the browser's HTTP authentication prompt (initially reused the owner dashboard credentials).
- `BLUEPRINT_ADMIN_USER` / `BLUEPRINT_ADMIN_PASSWORD`: the independent WordPress account.
- `BLUEPRINT_DB_*`: this installation's dedicated database connection.

The local nginx site is `/etc/nginx/sites-available/blueprint.tunca.local.conf`. TLS assets are under `/home/strangedenial/Hosting/Certificates/blueprint.tunca.local/`. Both are generated/installed outside Git. nginx protects every served asset and PHP request with HTTP authentication. It internally maps the custom dashboard path onto untouched WordPress core; the mu-plugin rewrites WordPress-generated admin/login URLs. Legacy entry points redirect with status 307 to preserve POST data. These paths are aliases, not a security boundary; HTTP authentication protects the private master.

WordPress configuration sets the admin cookie path to the custom route. It also disables automatic updates and the dashboard file editor, discourages indexing and keeps debug logs outside the document root. Themes can be installed by the owner. PHP is blocked in uploads, as are web requests to wp-config.php and XML-RPC.

## Production prerequisites

Production requires a separate PHP hosting entry and HTTPS certificate for the frontend subdomain, whole-site HTTP authentication, equivalent dashboard rewrites, and its own database. The inspected empty document root is `/home/citymody/tunca.site/blueprint`. Do not use the portfolio Node application's document root or SQLite database.

Supply `BLUEPRINT_DB_PROD_HOST`, `BLUEPRINT_DB_PROD_NAME`, `BLUEPRINT_DB_PROD_USER` and `BLUEPRINT_DB_PROD_PASSWORD` through the ignored root `.env`. Production configuration requires all four keys and never falls back to local `BLUEPRINT_DB_*` values. The production database host can include its port. Do not copy the local database, `wp-config.php`, salts, or local certificates to production. Fresh installation and later authorized snapshot provisioning are separate operations from portfolio deployment.

On this managed host, `.htaccess` authentication requires clearing the subdomain's **Static files** list so nginx does not serve those assets before Apache authentication. See the provider's [password protection instructions](https://www.ukraine.com.ua/ru/wiki/hosting/web-servers/apache/htaccess/file-and-directory-protect/). The owner created the subdomain/certificate and supplied the dedicated empty production database. On 2026-09-23, the API accepted and returned the empty static-file list; its normalization also converted two null optional values to empty strings and the unused PHP-FPM template to `default`, while retaining Apache.

### Initial installation artifact

This independent PHP site uses a one-time artifact installation, outside the portfolio Node deployment. Run `node deployment/blueprint/configure-production.mjs` to create an ignored private payload with fresh salts, explicit production database credentials, Apache routing/authentication, the mu-plugin and installer credentials. It refuses to overwrite an existing payload. The production WordPress password is saved as `BLUEPRINT_PROD_ADMIN_PASSWORD` in the root `.env`; the username remains `BLUEPRINT_ADMIN_USER`.

Package only these payload files plus `install-production.py` into a mode-600 tar archive. Transfer it through verified Citymody SSH/SCP to `deploy-incoming`, verify its SHA-256, and extract into a new mode-700 `shared/blueprint/bootstrap` directory. Run the installer there. It requires an empty blueprint document root and database, installs authentication first, downloads checksum-verified WordPress 7.1.2 without bundled content, and performs a fresh installation without importing data. Keep the password hash outside every document root at `/home/citymody/tunca.site/.blueprint.htpasswd` with mode 644. Apache runs separately from the PHP account and cannot traverse the mode-700 `shared` directory; never loosen that directory or other secret-file permissions for HTTP authentication. Remove the bootstrap secrets and temporary archive after successful installation. This documented artifact transport is solely for the blueprint, not an exception for other tracked application deployments.

The hosting API target is blueprint host `3545430` on account `487653`, Apache/PHP 8.4. Capture settings before changes and preserve unrelated fields. Clearing `static_files` routes all assets through Apache authentication; the provider may take five minutes to apply it. The portfolio host `3417442` is a separate application and must not be reconfigured for this task.

Production was freshly installed on 2026-09-23 at `https://blueprint.tunca.site/`, with dashboard `/mangojuice/`. The installer confirmed the database was empty before creating WordPress tables. It installed no theme or ordinary plugin, disabled indexing and configured pretty permalinks. Production theme files belong in `/home/citymody/tunca.site/blueprint/wp-content/themes/`. Local and production databases remain independent; neither was copied into the other.

The installer explicitly switches from the private artifact's umask 077 to umask 022 before downloading WordPress: public directories need mode 755 and public files mode 644 for Apache. `wp-config.php` remains mode 600 for the PHP account. The initial inherited umask caused Apache AH00529/403 after authentication; public-file permissions were corrected in place, with original modes recorded privately in `shared/blueprint/permissions-before-fix.json`.

## Acceptance

nginx configuration validation is a system activation check. The portfolio's only application check is `pnpm build` in `html/`; it does not verify WordPress routing. Browser acceptance is owner-led: HTTP authentication, WordPress sign-in/out, dashboard links/assets, password reset, media uploads, editor REST requests and theme activation need review before using the master as a clone source.

On 2026-09-23 the first browser request revealed Apache error AH01620: it could not read the original password file inside `shared/blueprint`. The authentication hash was moved to the Apache-readable location above, and the generated/deployed AuthUserFile path was corrected. The original configuration backup remains private in `shared/blueprint/htaccess-before-auth-fix`.

## Curated production content publication

The owner authorized publishing the local TuncaTech theme, active required plugins,
media, pages and reusable patterns on 2026-09-24, while preserving production users
and credentials. `publish-content.php export <private-json>` exports only published
pages/patterns, attachments, selected metadata and six presentation options. It
never exports SQL tables, accounts, plugin credentials or OAuth state. Import refuses
unrelated ID collisions and uses WordPress APIs against the production blueprint.

This is a separate, reviewed content artifact workflow: package the curated JSON,
publication script, theme (including compiled assets, excluding development
packages/secrets), required plugins and media. Transfer a checksum-verified private
archive into a new `shared/blueprint/publication-*` directory. Save a production-only
DB backup there before applying content, refuse existing theme/plugin destinations,
then publish through WP-CLI and activate the provided theme/plugins. Retain the
production config, users, salts and HTTP authentication unchanged. This authorization
does not permit general database synchronization or copying local demo instances.
