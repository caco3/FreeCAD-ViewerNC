#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# The 3D view is the library fcstd-js, referenced as "file:../fcstd-js" in package.json. This clones it next to this
# repository at the version in FCSTD_JS_REF (a tag or branch of https://github.com/caco3/fcstd-js) when it is not there
# yet. CI runs it before "npm ci"; locally you normally have your own checkout and nothing happens.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
LIB=$ROOT/../fcstd-js
REF=$(tr -d '[:space:]' < "$ROOT/FCSTD_JS_REF")
if [ -d "$LIB" ]; then
	echo "Using $(cd "$LIB" && pwd) (not touched)"
	exit 0
fi
# FCSTD_JS_TOKEN: only needed while fcstd-js is a private repository
URL=https://${FCSTD_JS_TOKEN:+x-access-token:$FCSTD_JS_TOKEN@}github.com/caco3/fcstd-js
git clone --quiet --depth 1 --branch "$REF" "$URL" "$LIB"
# The library resolves three, JSZip and occt-import-js from its own node_modules
(cd "$LIB" && npm ci --omit=dev --no-audit --no-fund --silent)
echo "Cloned fcstd-js $REF"
