# FreeCADViewerNC

Opens [FreeCAD](https://www.freecad.org/) `.FCStd` files in 3D right in Nextcloud Files, like images and PDFs, and shows the picture stored in the file as thumbnail.

**This is an unofficial companion app.** It is not affiliated with, endorsed by, or supported by the FreeCAD project or
Nextcloud GmbH. Do not report problems with it to them: use the [issues of this repository](https://github.com/caco3/FreeCADViewerNC/issues).
It contains no FreeCAD code: it reads the file format (a zip with XML and OpenCASCADE BREP shapes) with the library
[fcstd-js](https://github.com/caco3/fcstd-js), which renders it with three.js and a WebAssembly build of OpenCASCADE.

![3D view in Nextcloud](docs/screenshots/viewer.png)

## How it works

- Click a `.FCStd` file in Files (or on a public share page): it opens in the same viewer window as images and PDFs.
- Orbit with the left mouse button, pan with the right, zoom with the wheel; standard views, fit, edges, wireframe.
  Click an object to select it in the tree.
- The **object tree** follows the FreeCAD document (groups, App::Part) and uses its colours, transparency and visibility.
  Tick an object to show it; a PartDesign body shows its tip. Objects that are hidden in FreeCAD are only converted when you switch them on.
- Everything happens **in your browser**: the server only delivers the file. FreeCAD is not needed, and the model is not
  recomputed: you see the geometry as it was saved. Files saved without the FreeCAD GUI have no visibility information:
  the objects that no other object uses are shown.
- The file list shows the picture that FreeCAD stored in the file (`thumbnails/Thumbnail.png`); files without one keep the generic icon.
- The colours follow your Nextcloud theme (light, dark, custom colours).

Links into other FreeCAD files (assemblies) are followed when those files are in the same folder structure as in FreeCAD.
On a public link to a single file they are not available: share the folder instead.

## To do

- [ ] Rendering and performance live in [fcstd-js](https://github.com/caco3/fcstd-js#to-do): texts and dimensions, faster first load of large files.
- [x] `oc_sharing_share_recipients` warning of `occ upgrade`: the table belongs to Nextcloud's own `sharing` app (this app creates no tables); it did not show up on the current Nextcloud 35 image.
- [x] Pin `FCSTD_JS_REF` to a library release.
- [x] Follow links into other documents.
- [ ] Decide whether to keep converted shapes in the browser (`persistentCache` of fcstd-js): reopening a large file gets faster, but its geometry stays on that computer.
- [ ] First release: CHANGELOG section, annotated tag `v<x.y.z>`, App Store upload.
- [x] Test with large files on a real GPU (GeForce GTX 1050 Ti): 12 MB / 500,000 triangles load in about 23 s and rotate at 50–60 fps.

## Install

Nextcloud 33–35 (the Viewer app, shipped with Nextcloud, must be enabled). Download `freecadviewernc-<version>.tar.gz` from the releases,
unpack it into `apps/` (or `custom_apps/`) and enable *FreeCADViewerNC* under *Apps*, or `php occ app:enable freecadviewernc`.
Removing the app (not only disabling it) takes the file type out of `config/mimetypemapping.json` again.
After an update of the files, run `php occ upgrade` (the browser shows "Update required").

Installing registers the file type `application/x-extension-fcstd` for `.FCStd` in `config/mimetypemapping.json` and gives
files that are already in Nextcloud that type. If the config directory is not writable, add this to `config/mimetypemapping.json`
yourself and run `php occ maintenance:mimetype:update-db --repair-filecache`:

```json
{ "fcstd": ["application/x-extension-fcstd"] }
```

## Security

[SECURITY.md](SECURITY.md): the server does not process the 3D data; the page's Content-Security-Policy is not relaxed.

## Development

This app is developed with AI assistance (Claude), reviewed and tested by the author.

```
tools/fetch-lib.sh        # clones fcstd-js next to this repository if you do not have it (package.json uses file:../fcstd-js)
npm install
npm test                  # Vitest
vendor/bin/phpunit        # composer install first (run Composer and PHP 8.2 with the zip extension in Docker if needed)
tools/package.sh          # build/freecadviewernc-<version>.tar.gz
tools/deploy.sh <ssh-host> [nextcloud-dir] [occ-prefix]
tests/integration/run.sh  # Nextcloud 35 in Docker with the packed app: API checks and a browser test
```

See [tests/README.md](tests/README.md) and [CLAUDE.md](CLAUDE.md). The version comes from git tags (`tools/version.sh`).
The same 3D view as a standalone web page: [fcstd-viewer-web](https://github.com/caco3/fcstd-viewer-web).

Licence AGPL-3.0-or-later. three.js (MIT), JSZip (MIT), occt-import-js (LGPL-2.1) and OpenCASCADE (LGPL-2.1 with exception) are bundled in the built app; the release archive has their licence texts in `licenses/`.

## GitHub Actions
`CI` (PHP 8.2–8.4: lint, unit tests, php-cs-fixer, Psalm; frontend: ESLint, tests, package, App Store schema check), `Integration` (Nextcloud 35 in Docker),
`Build` (every push to main: the package as the rolling pre-release "Latest build"), `Release` (tag `v*`: package attached to a GitHub release) and `App Store` (by hand). They fetch the library with `tools/fetch-lib.sh`.
How a release is published: [docs/APPSTORE.md](docs/APPSTORE.md).
