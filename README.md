# FreeCAD Viewer for Nextcloud

Opens FreeCAD `.FCStd` files in Nextcloud's file viewer (the modal that shows images and PDFs) and uses the picture stored in the file as thumbnail in the file list.
The 3D view is [fcstd-js](../fcstd-js) and runs entirely in the browser: the server only delivers the file.

## What it does
- registers the file type `application/x-extension-fcstd` for `.FCStd` (adds it to `config/mimetypemapping.json` on install/upgrade and fixes already uploaded files)
- registers a handler in the Viewer app: click a `.FCStd` file in Files (or in a public share) to see it in 3D
- thumbnail provider: `thumbnails/Thumbnail.png` from inside the file
- allows WebAssembly in the Content-Security-Policy (`'wasm-unsafe-eval'`, not JavaScript eval): the 3D kernel is OpenCASCADE compiled to WebAssembly

Needs the Viewer app (shipped with Nextcloud). Nextcloud 33–35.

## Build and install
```
npm install
tools/package.sh          # build/fcstdviewer-<version>.tar.gz, unpack into apps/ or custom_apps/
tools/deploy.sh <ssh-host> [nextcloud-dir] [occ-prefix]
```
The version comes from git tags (`tools/version.sh`), as in AegisNC.

## Limits
Shows the saved geometry only (no recomputation); no `App::Link`, per-face colours or sketches yet. See fcstd-js.

Licence AGPL-3.0-or-later. Not affiliated with the FreeCAD project or Nextcloud GmbH.
