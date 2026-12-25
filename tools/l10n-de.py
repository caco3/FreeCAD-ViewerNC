#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Writes l10n/de.{js,json} (informal "du"), l10n/de_DE.{js,json} (formal "Sie") and an empty
l10n/en_GB.{js,json} in the format
Nextcloud loads for apps. Swiss spelling: "ss", never the sharp s. Run after changing UI texts."""
import json
import os

ROOT = os.path.join(os.path.dirname(__file__), '..')
PLURAL = 'nplurals=2; plural=(n != 1);'

# English: (du, Sie); a plain string is the same for both.
T = {
    '3MF files (.3mf)': '3MF-Dateien (.3mf)',
    'A file opens much faster the next time, and an unchanged one is not downloaded again. The files and their geometry stay in each user\'s browser until the login page is shown again, for example after logging out. Needs HTTPS. When switched off, they are deleted the next time the user opens Nextcloud.':
        'Eine Datei öffnet sich beim nächsten Mal viel schneller, und eine unveränderte wird nicht erneut heruntergeladen. Die Dateien und ihre Geometrie bleiben im Browser jeder Person, bis wieder die Anmeldeseite erscheint, zum Beispiel nach dem Abmelden. Braucht HTTPS. Beim Ausschalten werden sie gelöscht, sobald die Person Nextcloud das nächste Mal öffnet.',
    'Back': 'Hinten',
    'Bottom': 'Unten',
    'Could not convert {label}: {message}': '{label} konnte nicht angezeigt werden: {message}',
    'Document': 'Dokument',
    'Downloading: {received} MB': 'Wird heruntergeladen: {received} MB',
    'Downloading: {received} of {total} MB': 'Wird heruntergeladen: {received} von {total} MB',
    'Edges': 'Kanten',
    'CAD Viewer 3D': 'CAD Viewer 3D',
    'Faster reload': 'Schneller erneut öffnen',
    'File types': 'Dateitypen',
    'Fit': 'Einpassen',
    'FreeCAD files (.FCStd)': 'FreeCAD-Dateien (.FCStd)',
    'Keep cached models in the browser': 'Zwischengespeicherte Modelle im Browser behalten',
    'STEP files (.step, .stp)': 'STEP-Dateien (.step, .stp)',
    'STL files (.stl)': 'STL-Dateien (.stl)',
    'Which files open in CAD Viewer 3D. Changes apply when a page is loaded again.':
        'Welche Dateien sich in CAD Viewer 3D öffnen. Änderungen gelten, wenn eine Seite neu geladen wird.',
    'Front': 'Vorne',
    'Isometric': 'Isometrisch',
    'Left': 'Links',
    'Load anyway': 'Trotzdem laden',
    'Save image': 'Bild speichern',
    'This file is large ({size} MB). Showing it can take a while and needs a lot of memory.':
        'Diese Datei ist gross ({size} MB). Die Anzeige kann eine Weile dauern und braucht viel Speicher.',
    'Linked files not available: {files}': 'Verknüpfte Dateien nicht verfügbar: {files}',
    'Objects': 'Objekte',
    'WebGL is not available in this browser, so the 3D view cannot be shown. In Chrome, switch on "Use graphics acceleration when available" in the system settings and check chrome://gpu.': (
        'WebGL ist in diesem Browser nicht verfügbar, darum kann die 3D-Ansicht nicht angezeigt werden. Schalte in Chrome in den Systemeinstellungen «Grafikbeschleunigung verwenden, wenn verfügbar» ein und prüfe chrome://gpu.',
        'WebGL ist in diesem Browser nicht verfügbar, darum kann die 3D-Ansicht nicht angezeigt werden. Schalten Sie in Chrome in den Systemeinstellungen «Grafikbeschleunigung verwenden, wenn verfügbar» ein und prüfen Sie chrome://gpu.'),
    'Preparing {label} ({done}/{total})': '{label} wird aufbereitet ({done}/{total})',
    'Right': 'Rechts',
    'This file cannot be shown: {message}': 'Diese Datei kann nicht angezeigt werden: {message}',
    'Top': 'Oben',
    'Transparent': 'Transparent',
    'View': 'Ansicht',
    'Wireframe': 'Drahtgitter',
}

for lang, idx in (('de', 0), ('de_DE', 1)):
    tr = {k: (v if isinstance(v, str) else v[idx]) for k, v in T.items()}
    assert not any('ß' in s for s in tr.values()), 'use ss'
    with open(os.path.join(ROOT, 'l10n', lang + '.json'), 'w', encoding='utf-8') as f:
        json.dump({'translations': tr, 'pluralForm': PLURAL}, f, ensure_ascii=False, indent=4)
        f.write('\n')
    with open(os.path.join(ROOT, 'l10n', lang + '.js'), 'w', encoding='utf-8') as f:
        f.write('OC.L10N.register(\n    "cadviewer3d",\n    ')
        json.dump(tr, f, ensure_ascii=False, indent=4)
        f.write(',\n    "' + PLURAL + '"\n);\n')
# British English is Nextcloud's "en_GB"; without a file for it Nextcloud falls back to the
# browser's language, so English users with a German browser would see German.
for lang in ('en_GB',):
    with open(os.path.join(ROOT, 'l10n', lang + '.json'), 'w', encoding='utf-8') as f:
        json.dump({'translations': {}, 'pluralForm': PLURAL}, f, indent=4)
        f.write('\n')
    with open(os.path.join(ROOT, 'l10n', lang + '.js'), 'w', encoding='utf-8') as f:
        f.write('OC.L10N.register(\n    "cadviewer3d",\n    {},\n    "' + PLURAL + '"\n);\n')
print('written', len(T), 'strings')
