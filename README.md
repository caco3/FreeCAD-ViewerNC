# CAD Viewer 3D

Opens [FreeCAD](https://www.freecad.org/) `.FCStd`, STEP (`.step`, `.stp`), STL and 3MF files in 3D right in Nextcloud Files, like images and PDFs. FreeCAD and 3MF files show the picture stored in them as thumbnail.

**This is an unofficial companion app.** It is not affiliated with, endorsed by, or supported by the FreeCAD project or
Nextcloud GmbH. Do not report problems with it to them: use the [issues of this repository](https://github.com/caco3/CADViewer3D/issues).
It contains no FreeCAD code: it reads the file format (a zip with XML and OpenCASCADE BREP shapes) with the library
[fcstd-js](https://github.com/caco3/fcstd-js), which renders it with three.js and a WebAssembly build of OpenCASCADE.

![3D view in Nextcloud](docs/screenshots/viewer.png)

## Supported file types

| Type | Extensions | What you see | Thumbnail |
| --- | --- | --- | --- |
| FreeCAD | `.FCStd` | the saved geometry with the object tree, colours, transparency and visibility | yes, the picture in the file |
| STEP | `.step`, `.stp` | the assembly structure, names and colours | no |
| STL (binary or text) | `.stl` | a single mesh without colour, with edge lines | no |
| 3MF | `.3mf` | the parts in their places, with names and colours | yes, if the file holds a PNG |

The same viewer as a web page, without Nextcloud: [CAD Viewer 3D (web)](https://github.com/caco3/CADViewer3D-web).

## How it works

- Click a `.FCStd`, STEP, STL or 3MF file in Files (or on a public share page): it opens in the same viewer window as images and PDFs.
- Orbit with the left mouse button, pan with the right, zoom with the wheel; standard views, fit, edges, wireframe.
  Click an object to select it in the tree.
- The **object tree** follows the FreeCAD document (groups, App::Part) and uses its colours, transparency and visibility.
  A PartDesign body shows its tip. Objects that are hidden in FreeCAD are only converted when you switch them on.
- A click on an object's box in the tree goes from solid to see-through to hidden; objects that are transparent in the file start as see-through. This changes only the view, not the file.
- Everything happens **in your browser**: the server only delivers the file. FreeCAD is not needed, and the model is not
  recomputed: you see the geometry as it was saved. Files saved without the FreeCAD GUI have no visibility information:
  the objects that no other object uses are shown.
- Sketches, meshes, image planes, texts and dimensions are shown too.
- **STEP** files show their assembly structure, names and colours, but not the colour of single faces. They are converted in one piece, so a large one takes
  a while before anything appears (at most ten minutes). **STL** files are a single mesh without colour.
  STL and 3MF files have lines where the surface folds, up to a million triangles per file.
  Neither holds a preview picture: they keep the generic icon.
- **3MF** files show their parts with names, units and colours. Files of Bambu Studio and OrcaSlicer also show the
  filament colour of each part; painted triangles are not shown.
- Another app that already handles STEP, STL or 3MF keeps them; FreeCAD files are not affected.
- **Save image** downloads the current view as a PNG.
- On phones and tablets, one finger turns the model and two fingers zoom and move it.
- Files over 50 MB (20 MB on touch devices) are loaded only after you confirm.
- The file list shows the picture that FreeCAD stored in the file (`thumbnails/Thumbnail.png`); files without one keep the generic icon.
- The colours follow your Nextcloud theme (light, dark, custom colours).
- Files and what was made from them are kept in the browser: an unchanged file opens much faster the next time and is not
  downloaded again. See [Settings](#settings). Needs HTTPS.

Links into other FreeCAD files (assemblies) are followed when those files are in the same folder structure as in FreeCAD.
On a public link to a single file they are not available: share the folder instead.

## Settings

Administration settings → *CAD Viewer 3D*:

| Setting | Default | |
| --- | --- | --- |
| FreeCAD, STEP, STL, 3MF | on | which files open in the 3D viewer; thumbnails stay |
| Keep cached models in the browser | on | faster reload, and an unchanged file is not downloaded again. The files (at most 512 MB, none above 200 MB) and their geometry (IndexedDB, at most 512 MB) stay in each user's browser until the login page is shown there again (after logging out or when the session has expired). Closing the browser without logging out keeps them. Switching it off deletes them the next time the user opens Nextcloud |

From the command line: `php occ config:app:set cadviewer3d types_stl --value=0` (also `types_fcstd`, `types_step`, `types_3mf`, `cache`).

## To do

Release
- [ ] App Store: wait for the [certificate](https://github.com/nextcloud/app-certificate-requests/pull/1647), register the app, add the repository secrets, run the *App Store* workflow ([steps](docs/APPSTORE.md)).
- [ ] After listing: App Store link and `occ app:install` under *Install*.

Security
- [ ] Development packages: `npm audit` still reports 16 low and moderate issues that need a breaking update of the build tools.

Performance
- [ ] Faster first load of large files (12 MB take about 23 s): in [fcstd-js](https://github.com/caco3/fcstd-js#to-do).

## Install

Nextcloud 33–35 (the Viewer app, shipped with Nextcloud, must be enabled). Download `cadviewer3d-<version>.tar.gz` from the releases,
unpack it into `apps/` (or `custom_apps/`) and enable *CAD Viewer 3D* under *Apps*, or `php occ app:enable cadviewer3d`.
Removing the app (not only disabling it) takes the file type out of `config/mimetypemapping.json` again.
After an update of the files, run `php occ upgrade` (the browser shows "Update required").

Installing registers the file type `application/x-extension-fcstd` for `.FCStd` in `config/mimetypemapping.json` and gives
files that are already in Nextcloud that type. If the config directory is not writable, add this to `config/mimetypemapping.json`
yourself and run `php occ maintenance:mimetype:update-db --repair-filecache`:

```json
{ "fcstd": ["application/x-extension-fcstd"] }
```

## Security

[SECURITY.md](SECURITY.md): the server does not process the 3D data; the only addition to the page's Content-Security-Policy is `worker-src 'self'`.

## Development

This app is developed with AI assistance (Claude), reviewed and tested by the author.

```
tools/fetch-lib.sh        # clones fcstd-js next to this repository if you do not have it (package.json uses file:../fcstd-js)
npm install
npm test                  # Vitest
vendor/bin/phpunit        # composer install first (run Composer and PHP 8.2 with the zip extension in Docker if needed)
tools/package.sh          # build/cadviewer3d-<version>.tar.gz
tools/deploy.sh <ssh-host> [nextcloud-dir] [occ-prefix]
tests/integration/run.sh  # Nextcloud 35 (NC_VERSION=33/34) in Docker with the packed app: API checks and a browser test
```

See [tests/README.md](tests/README.md) and [CLAUDE.md](CLAUDE.md). The version comes from git tags (`tools/version.sh`).
The same 3D view as a standalone web page: [CAD Viewer 3D (web)](https://github.com/caco3/CADViewer3D-web).

Licence AGPL-3.0-or-later. three.js (MIT), JSZip (MIT), occt-import-js (LGPL-2.1) and OpenCASCADE (LGPL-2.1 with exception) are bundled in the built app; the release archive has their licence texts in `licenses/`.

## GitHub Actions
`CI` (PHP 8.2–8.4: lint, unit tests, php-cs-fixer, Psalm; frontend: ESLint, tests, package, App Store schema check), `Integration` (Nextcloud 33, 34 and 35 in Docker),
`Build` (every push to main: the package as the rolling pre-release "Latest build"), `Release` (tag `v*`: package attached to a GitHub release) and `App Store` (by hand). They fetch the library with `tools/fetch-lib.sh`.
How a release is published: [docs/APPSTORE.md](docs/APPSTORE.md).
