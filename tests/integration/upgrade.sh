#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Switch test: the app was called FreeCADViewerNC (id freecadviewernc) before it became CAD Viewer 3D. Installs a release
# of the old app (FROM, default v0.2.0, downloaded from GitHub) with its files in Nextcloud, removes it, installs the
# packed app of this checkout and runs the API checks. SKIP_PACKAGE=1 as for run.sh.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
COMPOSE=(docker compose -f "$HERE/docker-compose.yml")
export CADVIEWER3D_IT_PORT=${CADVIEWER3D_IT_PORT:-8091}
export NC_VERSION=${NC_VERSION:-35}
FROM=${FROM:-v0.2.0}
OLD_ID=freecadviewernc

[ "${SKIP_PACKAGE:-0}" = 1 ] || (cd "$ROOT" && tools/package.sh)
OLD=$(mktemp -d)
trap 'rm -rf "$OLD"; "${COMPOSE[@]}" down -v >/dev/null 2>&1' EXIT
curl -sfL -o "$OLD/old.tar.gz" "https://github.com/caco3/CADViewer3D/releases/download/$FROM/$OLD_ID-${FROM#v}.tar.gz"
"${COMPOSE[@]}" down -v --remove-orphans >/dev/null 2>&1
"${COMPOSE[@]}" up -d --wait
"${COMPOSE[@]}" cp "$OLD/old.tar.gz" nextcloud:/tmp/old.tar.gz
"${COMPOSE[@]}" exec -T nextcloud sh -c "mkdir /tmp/old && tar -xzf /tmp/old.tar.gz -C /tmp/old && APP=/tmp/old/$OLD_ID APP_ID=$OLD_ID sh /setup.sh"
# the old app first: its uninstall step takes the file type away again, the new one registers it afresh
"${COMPOSE[@]}" exec -T -u www-data nextcloud php occ app:remove "$OLD_ID"
"${COMPOSE[@]}" exec -T nextcloud sh -c 'cp -r /app custom_apps/cadviewer3d && chown -R www-data:www-data custom_apps/cadviewer3d'
"${COMPOSE[@]}" exec -T -u www-data nextcloud php occ app:enable cadviewer3d
sleep 4
echo "## API after switching from $OLD_ID $FROM"
node "$HERE/api.mjs"
