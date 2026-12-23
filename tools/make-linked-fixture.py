#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Writes tests/fixtures/linked.FCStd: no geometry of its own, only a link to the pin in demo.FCStd next to it."""
import os
import zipfile

DOCUMENT = """<?xml version="1.0" encoding="utf-8"?>
<Document SchemaVersion="4">
<Objects Count="1"><Object type="App::Link" name="Link" id="1"/></Objects>
<ObjectData Count="1"><Object name="Link"><Properties Count="2">
<Property name="Label" type="App::PropertyString"><String value="Linked pin"/></Property>
<Property name="LinkedObject" type="App::PropertyXLink"><XLink file="demo.FCStd" name="{target}"/></Property>
</Properties></Object></ObjectData>
</Document>
"""

TARGET = 'Cylinder'  # the object labelled "Pin"
path = os.path.join(os.path.dirname(__file__), '..', 'tests', 'fixtures', 'linked.FCStd')
with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr(zipfile.ZipInfo('Document.xml'), DOCUMENT.format(target=TARGET))
