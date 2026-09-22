#!/usr/bin/env bash
set -euo pipefail
umask 077
action="${1:?Action required}"
sha="${2:?Commit required}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]]
root=/home/citymody/tunca.site
release="$root/next-releases/$sha"
state="$root/deploy-state/$sha.static-previous"
current="$root/www/current"
active_env="$root/shared/backend.env"
pending_env="$root/deploy-incoming/$sha.backend.env"
[[ "$(id -un)" == citymody && -L "$current" && -f "$root/www/.tunca-launcher" ]]
exec 9>"$root/deploy-state/static-deploy.lock"
flock -n 9

restore_previous() {
  local previous target temporary
  previous="$(cat "$state")"
  [[ "$previous" =~ ^\.\./next-releases/[0-9a-f]{40}$ && -d "$root/www/$previous" ]] || return 1
  target="$(readlink "$current")"
  [[ "$target" == "../next-releases/$sha" || "$target" == "$previous" ]] || return 1
  # New deployments always save the environment before creating the state marker.
  # Older releases without either env marker cannot be safely rolled back here.
  if [[ -f "$state.env" ]]; then
    temporary="$(mktemp "$root/shared/backend.env.restore.XXXXXX")" || return 1
    cp "$state.env" "$temporary" && chmod 600 "$temporary" && mv -f "$temporary" "$active_env" || return 1
  elif [[ -f "$state.env-absent" ]]; then
    rm -f "$active_env" || return 1
  else
    echo 'Missing environment rollback snapshot; refusing a partial rollback.' >&2
    return 1
  fi
  temporary="$root/www/current.rollback-$sha"
  [[ ! -e "$temporary" && ! -L "$temporary" ]] || return 1
  ln -s "$previous" "$temporary" && mv -Tf "$temporary" "$current" || return 1
}

case "$action" in
  activate)
    (cd "$root/deploy-incoming" && sha256sum --check "$sha.sha256")
    [[ -s "$pending_env" && ! -L "$pending_env" ]]
    # Validate privately before changing either the active release or its environment.
    /usr/local/node26/bin/node - "$pending_env" "$active_env" <<'NODE'
const fs = require('node:fs');
const { parseEnv } = require('node:util');
try {
  const next = parseEnv(fs.readFileSync(process.argv[2], 'utf8'));
  const slug = (next.DASHBOARD_SLUG || '').replace(/^\/+|\/+$/g, '');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug) || ['api', 'simple', 'pardus'].includes(slug.toLowerCase()) ||
      !next.DASHBOARD_ADMIN_USER || /[:\r\n]/.test(next.DASHBOARD_ADMIN_USER) || !next.DASHBOARD_ADMIN_PASS ||
      !/^[a-f0-9]{64}$/i.test(next.BACKEND_ENCRYPTION_KEY || '') || next.SITE_ORIGIN !== 'https://www.tunca.site') throw new Error();
  for (const key of ['ANALYTICS_ENABLED', 'ANALYTICS_TRUST_LOOPBACK_PROXY']) {
    if (!['true', 'false'].includes(next[key])) throw new Error();
  }
  if (fs.existsSync(process.argv[3])) {
    const previous = parseEnv(fs.readFileSync(process.argv[3], 'utf8'));
    if (previous.BACKEND_ENCRYPTION_KEY && previous.BACKEND_ENCRYPTION_KEY.toLowerCase() !== next.BACKEND_ENCRYPTION_KEY.toLowerCase()) throw new Error();
  }
} catch {
  console.error('Production environment validation failed; check dashboard, origin, analytics flags and unchanged encryption key.');
  process.exit(1);
}
NODE
    if [[ ! -d "$release" ]]; then
      staging="$(mktemp -d "$root/next-releases/.static-$sha.XXXXXX")"
      trap 'echo "Activation failed; staging preserved at $staging" >&2' ERR
      tar -xzf "$root/deploy-incoming/$sha.tar.gz" -C "$staging" --no-same-owner
      [[ "$(cat "$staging/REVISION")" == "$sha" ]]
      [[ -f "$staging/server.js" && -f "$staging/node_modules/sirv/package.json" ]]
      [[ -f "$staging/public/index.html" && -f "$staging/public/pardus/en/index.html" && -f "$staging/public/simple/index.html" ]]
      [[ -f "$staging/public/tracking-manifest.json" && ! -e "$staging/public/admin.html" ]]
      mv "$staging" "$release"
      trap - ERR
    fi
    [[ "$(cat "$release/REVISION")" == "$sha" ]]
    previous="$(readlink "$current")"
    if [[ "$previous" == "../next-releases/$sha" ]]; then
      cmp -s "$pending_env" "$active_env" || { echo 'Use a new commit to deploy changed environment settings.' >&2; exit 1; }
      rm -f "$pending_env"
    else
      [[ "$previous" =~ ^\.\./next-releases/[0-9a-f]{40}$ && -d "$root/www/$previous" ]]
      [[ ! -e "$state" && ! -e "$state.env" && ! -e "$state.env-absent" ]] || { echo 'Release already has rollback state; use a new commit.' >&2; exit 1; }
      if [[ -f "$active_env" ]]; then
        cp "$active_env" "$state.env"
        chmod 600 "$state.env"
      else
        : > "$state.env-absent"
      fi
      printf '%s\n' "$previous" > "$state"
      recover_activation() {
        local result=$?
        trap - EXIT
        if (( result != 0 )); then
          if restore_previous; then echo 'Activation failed; previous release and environment restored.' >&2
          else echo 'Automatic recovery failed; preserve deployment state for manual recovery.' >&2; fi
        fi
        exit "$result"
      }
      trap recover_activation EXIT
      trap 'exit 130' INT
      trap 'exit 143' TERM
      temporary="$(mktemp "$root/shared/backend.env.activate.XXXXXX")"
      cp "$pending_env" "$temporary"
      chmod 600 "$temporary"
      mv -f "$temporary" "$active_env"
      ln -s "../next-releases/$sha" "$root/www/current.static-$sha"
      mv -Tf "$root/www/current.static-$sha" "$current"
      rm -f "$pending_env"
      trap - EXIT INT TERM
    fi
    readlink "$current"
    ;;
  rollback)
    if [[ ! -f "$state" ]]; then
      [[ "$(readlink "$current")" != "../next-releases/$sha" ]]
      echo 'nothing-to-rollback'
    else
      restore_previous
      echo 'rollback-completed'
    fi
    ;;
  *) echo 'Expected activate or rollback' >&2; exit 2 ;;
esac
