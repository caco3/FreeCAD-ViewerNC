#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Builds the frontend and packs the app as build/fcstdnc-<name>.tar.gz (App Store layout: fcstdnc/...).
# The version comes from git (tools/version.sh) and is written into the packed appinfo/info.xml;
# the one in the repository stays 0.0.0. Prints the path of the archive.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
VERSION=$(tools/version.sh)
NAME=$(tools/version.sh --name)
[ "${SKIP_BUILD:-}" = 1 ] || npm run build --silent >&2
rm -rf build/fcstdnc && mkdir -p build/fcstdnc
rsync -a \
	--exclude '.git*' --exclude '.github' --exclude 'build' --exclude 'node_modules' --exclude 'vendor' --exclude 'src' \
	--exclude 'tests' --exclude 'tools' --exclude 'docs' --exclude '*.md' --exclude 'package*.json' --exclude 'composer.*' \
	--exclude 'phpunit.xml' --exclude '.phpunit*' --exclude '.php-cs-fixer*' --exclude 'psalm.xml' --exclude 'eslint.config.mjs' --exclude '*.map' --exclude 'vite.config.js' --exclude 'vitest.config.js' \
	./ build/fcstdnc/
cp README.md CHANGELOG.md SECURITY.md LICENSE build/fcstdnc/
sed -i "s|<version>[^<]*</version>|<version>$VERSION</version>|" build/fcstdnc/appinfo/info.xml
grep -q "<version>$VERSION</version>" build/fcstdnc/appinfo/info.xml || { echo "version not written to info.xml" >&2; exit 1; }
rm -f build/fcstdnc-*.tar.gz
tar -czf "build/fcstdnc-$NAME.tar.gz" -C build fcstdnc
echo "build/fcstdnc-$NAME.tar.gz"
