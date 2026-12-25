#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# End-to-end tests: packs the app, starts Nextcloud 35 (NC_VERSION=33 or 34 for the older ones) in Docker with it, creates the test user
# and files (setup.sh), then runs the API checks (api.mjs) and the browser tests
# (../ui/smoke.mjs and settings.mjs, needs Chrome or Chromium; CHROME=/path overrides /usr/bin/google-chrome).
# KEEP=1 leaves the container running (http://localhost:8091, alice / Test-alice-2026);
# ENCRYPTION=1 runs everything with server-side encryption; BROWSER=firefox the browser test in Firefox.
# SKIP_PACKAGE=1 uses the existing build/cadviewer3d.
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
COMPOSE=(docker compose -f "$HERE/docker-compose.yml")
export CADVIEWER3D_IT_PORT=${CADVIEWER3D_IT_PORT:-8091}
RESULTS=$HERE/results
export NC_VERSION=${NC_VERSION:-35}
rm -rf "$RESULTS" && mkdir -p "$RESULTS"

if [ "${SKIP_PACKAGE:-0}" != 1 ]; then
	(cd "$ROOT" && tools/package.sh) || exit 1
fi
"${COMPOSE[@]}" down -v --remove-orphans >/dev/null 2>&1
"${COMPOSE[@]}" up -d --wait || { "${COMPOSE[@]}" logs --tail 100; exit 1; }
"${COMPOSE[@]}" exec -T -e ENCRYPTION="${ENCRYPTION:-0}" nextcloud sh /setup.sh || { "${COMPOSE[@]}" logs --tail 100; exit 1; }

STATUS=0
echo "# Nextcloud $NC_VERSION" | tee "$RESULTS/results.md"
echo "## API" | tee -a "$RESULTS/results.md"
node "$HERE/api.mjs" 2>&1 | tee -a "$RESULTS/results.md"
[ "${PIPESTATUS[0]}" -eq 0 ] || STATUS=1
echo "## Browser" | tee -a "$RESULTS/results.md"
NC_URL=http://localhost:$CADVIEWER3D_IT_PORT NC_USER=alice NC_PASS=Test-alice-2026 DIR=/FreeCAD SHOTS="$RESULTS/screenshots" \
	node "$ROOT/tests/ui/smoke.mjs" 2>&1 | tee -a "$RESULTS/results.md"
[ "${PIPESTATUS[0]}" -eq 0 ] || STATUS=1

# The administration page: in Chrome only, it is not about the browser.
if [ "${BROWSER:-chrome}" != firefox ]; then
	echo "## Settings" | tee -a "$RESULTS/results.md"
	NC_URL=http://localhost:$CADVIEWER3D_IT_PORT NC_ADMIN_PASS=Test-Admin-2026 NC_USER=alice NC_PASS=Test-alice-2026 SHOTS="$RESULTS/screenshots" \
		node "$ROOT/tests/ui/settings.mjs" 2>&1 | tee -a "$RESULTS/results.md"
	[ "${PIPESTATUS[0]}" -eq 0 ] || STATUS=1
fi

# Last, as it removes the app: uninstalling takes the file type back.
echo "## Uninstall" | tee -a "$RESULTS/results.md"
"${COMPOSE[@]}" exec -T -u www-data nextcloud sh -c '
	php occ app:remove cadviewer3d >/dev/null || exit 1
	! grep -q fcstd config/mimetypemapping.json' \
	&& echo "ok   removing the app removes the file type" | tee -a "$RESULTS/results.md" \
	|| { echo "FAIL removing the app removes the file type" | tee -a "$RESULTS/results.md"; STATUS=1; }

if [ $STATUS -ne 0 ]; then
	"${COMPOSE[@]}" logs --no-color > "$RESULTS/containers.log" 2>&1
	"${COMPOSE[@]}" exec -T -u www-data nextcloud sh -c 'cat data/nextcloud.log 2>/dev/null' > "$RESULTS/nextcloud.log" 2>&1
fi
if [ "${KEEP:-0}" != 1 ]; then
	"${COMPOSE[@]}" down -v >/dev/null 2>&1
fi
exit $STATUS
