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
    'Back': 'Hinten',
    'Bottom': 'Unten',
    'Could not convert {label}: {message}': '{label} konnte nicht umgewandelt werden: {message}',
    'Edges': 'Kanten',
    'Fit': 'Einpassen',
    'Front': 'Vorne',
    'Isometric': 'Isometrisch',
    'Left': 'Links',
    'Objects': 'Objekte',
    'Preparing {label} ({done}/{total})': '{label} wird aufbereitet ({done}/{total})',
    'Right': 'Rechts',
    'This file cannot be shown: {message}': 'Diese Datei kann nicht angezeigt werden: {message}',
    'Top': 'Oben',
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
        f.write('OC.L10N.register(\n    "freecadviewernc",\n    ')
        json.dump(tr, f, ensure_ascii=False, indent=4)
        f.write(',\n    "' + PLURAL + '"\n);\n')
# British English is Nextcloud's "en_GB"; without a file for it Nextcloud falls back to the
# browser's language, so English users with a German browser would see German.
for lang in ('en_GB',):
    with open(os.path.join(ROOT, 'l10n', lang + '.json'), 'w', encoding='utf-8') as f:
        json.dump({'translations': {}, 'pluralForm': PLURAL}, f, indent=4)
        f.write('\n')
    with open(os.path.join(ROOT, 'l10n', lang + '.js'), 'w', encoding='utf-8') as f:
        f.write('OC.L10N.register(\n    "freecadviewernc",\n    {},\n    "' + PLURAL + '"\n);\n')
print('written', len(T), 'strings')
