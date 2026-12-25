#!/bin/sh
# SPDX-License-Identifier: AGPL-3.0-or-later
# Runs inside the Nextcloud container (as root): enables the app and creates the test user and files.
#   alice: FreeCAD files in /FreeCAD: linked.FCStd (links into demo.FCStd), demo.FCStd, nothumb.FCStd (no thumbnail inside), broken.FCStd (no zip)
set -eu
occ() { su -s /bin/sh www-data -c "php /var/www/html/occ $*"; }
data=$(occ config:system:get datadirectory)

occ app:disable firstrunwizard >/dev/null 2>&1 || true
cp -r /app /var/www/html/custom_apps/freecadviewernc
chown -R www-data:www-data /var/www/html/custom_apps/freecadviewernc
occ app:enable freecadviewernc
su -s /bin/sh www-data -c "OC_PASS=Test-alice-2026 php /var/www/html/occ user:add --password-from-env alice" >/dev/null
occ user:setting alice core lang en_GB
occ user:setting alice core locale en_GB

# The app's install step has registered the file type: files that are scanned now get it.
mkdir -p "$data/alice/files/FreeCAD"
cp /fixtures/demo.FCStd /fixtures/linked.FCStd /fixtures/nothumb.FCStd /fixtures/broken.FCStd "$data/alice/files/FreeCAD/"
chown -R www-data:www-data "$data/alice"
occ files:scan alice >/dev/null
su -s /bin/sh www-data -c "php /var/www/html/occ app:list --enabled" | grep ' freecadviewernc:'

# The web server keeps the app settings in its cache for 3 s: before that it may not know that the app is enabled
# (no thumbnail provider yet, HTTP 404).
sleep 4
