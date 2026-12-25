#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Writes tests/fixtures/blocks.3mf, an invented 3MF file for the tests: two coloured blocks and a preview picture."""
import os
import struct
import zipfile
import zlib

OUT = os.path.join(os.path.dirname(__file__), '..', 'tests', 'fixtures', 'blocks.3mf')

CORNERS = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]
TRIANGLES = [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4),
             (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]


def block(number, name, colour, x, y, z):
    vertices = ''.join(f'<vertex x="{a * x}" y="{b * y}" z="{c * z}"/>' for a, b, c in CORNERS)
    triangles = ''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a, b, c in TRIANGLES)
    return (f'<object id="{number}" name="{name}" type="model" pid="1" pindex="{colour}">'
            f'<mesh><vertices>{vertices}</vertices><triangles>{triangles}</triangles></mesh></object>')


def png(width, height, rgb):
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    rows = (b'\0' + bytes(rgb) * width) * height
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))


MODEL = ('<?xml version="1.0" encoding="UTF-8"?>'
         '<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>'
         '<basematerials id="1"><base name="red" displaycolor="#CC3333"/><base name="blue" displaycolor="#3355CC"/></basematerials>'
         + block(2, 'Base', 0, 60, 40, 5) + block(3, 'Tower', 1, 10, 10, 30) +
         '</resources><build><item objectid="2"/><item objectid="3" transform="1 0 0 0 1 0 0 0 1 25 15 5"/></build></model>')

RELS = ('<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>'
        '<Relationship Target="/Metadata/thumbnail.png" Id="rel1" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail"/>'
        '</Relationships>')

TYPES = ('<?xml version="1.0" encoding="UTF-8"?>'
         '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
         '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
         '<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>'
         '<Default Extension="png" ContentType="image/png"/></Types>')

with zipfile.ZipFile(OUT, 'w') as z:
    for name, content in (('[Content_Types].xml', TYPES), ('_rels/.rels', RELS), ('3D/3dmodel.model', MODEL),
                          ('Metadata/thumbnail.png', png(64, 64, (204, 51, 51)))):
        # a fixed date: the same file every time
        z.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), content, zipfile.ZIP_DEFLATED)
print(OUT)
