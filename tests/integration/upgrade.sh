#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Upgrade test: installs an earlier release (FROM, default v0.1.0, downloaded from GitHub) in Nextcloud, replaces it
# with the packed app of this checkout, runs "occ upgrade" and then the API checks. SKIP_PACKAGE=1 as for run.sh.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
COMPOSE=(docker compose -f "$HERE/docker-compose.yml")
export FREECADVIEWERNC_IT_PORT=${FREECADVIEWERNC_IT_PORT:-8091}
export NC_VERSION=${NC_VERSION:-35}
FROM=${FROM:-v0.1.0}

[ "${SKIP_PACKAGE:-0}" = 1 ] || (cd "$ROOT" && tools/package.sh)
OLD=$(mktemp -d)
trap 'rm -rf "$OLD"; "${COMPOSE[@]}" down -v >/dev/null 2>&1' EXIT
curl -sfL -o "$OLD/old.tar.gz" "https://github.com/caco3/FreeCADViewerNC/releases/download/$FROM/freecadviewernc-${FROM#v}.tar.gz"
"${COMPOSE[@]}" down -v --remove-orphans >/dev/null 2>&1
"${COMPOSE[@]}" up -d --wait
"${COMPOSE[@]}" cp "$OLD/old.tar.gz" nextcloud:/tmp/old.tar.gz
"${COMPOSE[@]}" exec -T nextcloud sh -c 'mkdir /tmp/old && tar -xzf /tmp/old.tar.gz -C /tmp/old && APP=/tmp/old/freecadviewernc sh /setup.sh'
"${COMPOSE[@]}" exec -T nextcloud sh -c 'rm -rf custom_apps/freecadviewernc && cp -r /app custom_apps/freecadviewernc && chown -R www-data:www-data custom_apps/freecadviewernc'
"${COMPOSE[@]}" exec -T -u www-data nextcloud php occ upgrade
"${COMPOSE[@]}" exec -T -u www-data nextcloud php occ app:list --enabled | grep ' freecadviewernc:'
sleep 4
echo "## API after the upgrade from $FROM"
node "$HERE/api.mjs"
