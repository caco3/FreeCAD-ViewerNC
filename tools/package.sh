#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Builds the frontend and packs the app as build/freecadviewernc-<name>.tar.gz (App Store layout: freecadviewernc/...).
# The version comes from git (tools/version.sh) and is written into the packed appinfo/info.xml;
# the one in the repository stays 0.0.0. Prints the path of the archive.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
VERSION=$(tools/version.sh)
NAME=$(tools/version.sh --name)
[ "${SKIP_BUILD:-}" = 1 ] || npm run build --silent >&2
rm -rf build/freecadviewernc && mkdir -p build/freecadviewernc
rsync -a \
	--exclude '.git*' --exclude '.npmrc' --exclude '.github' --exclude 'build' --exclude 'node_modules' --exclude 'vendor' --exclude 'src' \
	--exclude 'tests' --exclude 'tools' --exclude 'docs' --exclude '*.md' --exclude 'package*.json' --exclude 'FCSTD_JS_REF' --exclude 'composer.*' \
	--exclude 'phpunit.xml' --exclude '.phpunit*' --exclude '.php-cs-fixer*' --exclude 'psalm.xml' --exclude 'eslint.config.mjs' --exclude '*.map' --exclude 'vite.config.js' --exclude 'vitest.config.js' \
	./ build/freecadviewernc/
cp README.md CHANGELOG.md SECURITY.md LICENSE build/freecadviewernc/
# The bundles carry only the licence names (js/*.license): add the texts of the bundled libraries.
MODULES=$ROOT/../fcstd-js/node_modules
mkdir -p build/freecadviewernc/licenses
cp "$MODULES/occt-import-js/dist/license.occt-import-js.txt" build/freecadviewernc/licenses/occt-import-js.txt
cp "$MODULES/occt-import-js/dist/license.occt.txt" build/freecadviewernc/licenses/opencascade.txt
cp "$MODULES/three/LICENSE" build/freecadviewernc/licenses/three.txt
cp "$MODULES/jszip/LICENSE.markdown" build/freecadviewernc/licenses/jszip.md
sed -i "s|<version>[^<]*</version>|<version>$VERSION</version>|" build/freecadviewernc/appinfo/info.xml
grep -q "<version>$VERSION</version>" build/freecadviewernc/appinfo/info.xml || { echo "version not written to info.xml" >&2; exit 1; }
rm -f build/freecadviewernc-*.tar.gz
tar -czf "build/freecadviewernc-$NAME.tar.gz" -C build freecadviewernc
echo "build/freecadviewernc-$NAME.tar.gz"
