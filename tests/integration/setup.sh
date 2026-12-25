#!/bin/sh
# SPDX-License-Identifier: AGPL-3.0-or-later
# Runs inside the Nextcloud container (as root): enables the app and creates the test user and files.
# APP=<dir> (with APP_ID) installs another copy of the app (upgrade.sh); ENCRYPTION=1 switches server-side encryption on first.
#   alice: FreeCAD files in /FreeCAD: assembly.step, plate.stl, blocks.3mf, linked.FCStd (links into demo.FCStd), demo.FCStd, nothumb.FCStd (no thumbnail inside), broken.FCStd (no zip)
set -eu
APP_ID=${APP_ID:-cadviewer3d}
occ() { su -s /bin/sh www-data -c "php /var/www/html/occ $*"; }
data=$(occ config:system:get datadirectory)

occ app:disable firstrunwizard >/dev/null 2>&1 || true
cp -r "${APP:-/app}" "/var/www/html/custom_apps/$APP_ID"
chown -R www-data:www-data "/var/www/html/custom_apps/$APP_ID"
occ app:enable "$APP_ID"
su -s /bin/sh www-data -c "OC_PASS=Test-alice-2026 php /var/www/html/occ user:add --password-from-env alice" >/dev/null
occ user:setting admin core lang en_GB
occ user:setting alice core lang en_GB
occ user:setting alice core locale en_GB

if [ "${ENCRYPTION:-0}" = 1 ]; then
	occ app:enable encryption >/dev/null
	occ encryption:enable >/dev/null
	sleep 4
fi

# The app's install step has registered the file type: files that are scanned now get it.
if [ "${ENCRYPTION:-0}" = 1 ]; then
	# only what is uploaded is encrypted, not what is copied into the data folder
	dav=http://localhost/remote.php/dav/files/alice
	curl -sf -u alice:Test-alice-2026 -X MKCOL "$dav/FreeCAD"
	for f in demo.FCStd linked.FCStd nothumb.FCStd broken.FCStd assembly.step plate.stl blocks.3mf; do
		curl -sf -u alice:Test-alice-2026 -T "/fixtures/$f" "$dav/FreeCAD/$f"
	done
	head -c 6 "$data/alice/files/FreeCAD/demo.FCStd" | grep -q HBEGIN || { echo 'the files are not encrypted' >&2; exit 1; }
else
	mkdir -p "$data/alice/files/FreeCAD"
	cp /fixtures/demo.FCStd /fixtures/linked.FCStd /fixtures/nothumb.FCStd /fixtures/broken.FCStd /fixtures/assembly.step /fixtures/plate.stl /fixtures/blocks.3mf "$data/alice/files/FreeCAD/"
	chown -R www-data:www-data "$data/alice"
	occ files:scan alice >/dev/null
fi
su -s /bin/sh www-data -c "php /var/www/html/occ app:list --enabled" | grep " $APP_ID:"

# The web server keeps the app settings in its cache for 3 s: before that it may not know that the app is enabled
# (no thumbnail provider yet, HTTP 404).
sleep 4
