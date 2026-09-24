#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sha="${1:?Release commit required}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]]
[[ -f html/dist/index.html && -f html/dist/pardus/en/index.html && -f html/dist/simple/index.html ]]
[[ ! -e html/dist/admin.html ]]
[[ ! -e deployment/release ]]
mkdir -p deployment/release/public
cp -a html/dist/. deployment/release/public/
cp deployment/runtime/server.js deployment/runtime/package.json deployment/release/
cp -a deployment/runtime/backend deployment/runtime/dashboard deployment/release/
mkdir -p deployment/release/demos
cp deployment/demos/{worker.py,hosting_database.py,prepare-clone.php,demo-guard.php,cleanup.mjs,gateway.php} deployment/release/demos/
node deployment/export-case-drafts.mjs
cp -a deployment/runtime/node_modules deployment/release/
# Case JSON is a build input, not a public download or production editor API.
find deployment/release/public/pardus/cases -name '*.json' -type f -delete
printf '%s\n' "$sha" > deployment/release/REVISION
tar -C deployment/release -czf "deployment/$sha.tar.gz" .
(cd deployment && sha256sum "$sha.tar.gz" > "$sha.sha256")
