# Changelog

All notable changes to CAD Viewer 3D. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## 0.7.1 – 2026-12-26

### Fixed

- Objects that are transparent in the file start as see-through in the object tree, keep that transparency in this state,
  and are solid when shown as solid.

## 0.7.0 – 2026-12-25

### Added

- An unchanged file is not downloaded again: it is kept in the browser, and the server is only asked whether it has
  changed (same setting as the cached models).
- What the browser keeps is deleted when the login page is shown, so after logging out also in Chrome.

### Changed

- New icon: a machined angle bracket.
- The settings page is headed with the app's name, and speaks of cached instead of converted models.

### Fixed

- A row of the object tree keeps its height when its object is made see-through.

## 0.6.2 – 2026-12-25

### Fixed

- The pointer over a clicked checkbox of the viewer no longer turns into the text cursor.

## 0.6.1 – 2026-12-25

### Fixed

- The box of a see-through object in the object tree was far too large.

## 0.6.0 – 2026-12-25

### Added

- Objects can be made see-through in the object tree.
- Edge lines in STL and 3MF files.

## 0.5.1 – 2026-12-25

### Fixed
- 3MF files of Bambu Studio and OrcaSlicer show the filament colour of each part instead of grey.

## 0.5.0 – 2026-12-25

### Added
- 3MF files are shown, with their parts, names and colours, and with their preview picture as thumbnail.

## 0.4.0 – 2026-12-25

### Added
- Administration settings: which file types (FreeCAD, STEP, STL) open in the viewer.
- Converted models are kept in the browser, so a file opens much faster the next time. Can be switched off in the settings.

## 0.3.1 – 2026-12-25

### Changed
- "Save image" leaves the axis lines out of the picture.

### Fixed
- "Save image" could leave faces out of the picture on some graphics cards.

## 0.3.0 – 2026-12-25

**Renamed** from FreeCADViewerNC to **CAD Viewer 3D** (app id `cadviewer3d`). Nextcloud treats it as a new app: remove
`freecadviewernc` first, then enable `cadviewer3d`.

### Added
- STEP (`.step`, `.stp`) and STL files open in the 3D view (fcstd-js 0.3.0).
- "Save image": the current view is saved as a PNG.
- Very large files (over 50 MB, on touch devices over 20 MB) are loaded only after you confirm.

### Changed
- New app icon: a cube with a dimension line. `app.svg` is now the white and `app-dark.svg` the dark one, as Nextcloud expects.
- The toolbar buttons look like Nextcloud buttons, and the "View" list has its arrow again.
- Closing the viewer stops the download.
- Tests: touch gestures, Firefox, server-side encryption and the switch from FreeCADViewerNC.

## 0.2.0 – 2026-12-25

### Added
- Image planes, texts, annotations and Draft dimensions are shown (fcstd-js 0.2.1).

### Security
- A small file that unpacks to gigabytes is refused (over 1 GiB unpacked).

### Fixed
- The joints of an assembly show under "Joints" in the object tree.

### Changed
- Tests: the integration run covers Nextcloud 33, 34 and 35 and a public link to a single file; the viewer component is tested from mounting to closing.

## 0.1.2 – 2026-12-24

### Fixed
- The 3D view works on public share links: the browser blocked its web worker there.

### Changed
- Large files show how much has been downloaded.
- Thumbnails of files on local, unencrypted storage are read directly instead of from a temporary copy.

## 0.1.1 – 2026-12-24

### Security
- Thumbnails: a picture in the file that is larger than 5 MiB is not read, so a crafted file cannot make the preview request run out of memory.

## 0.1.0 – 2026-12-24

### Added
- Opens FreeCAD `.FCStd` files in Nextcloud's file viewer (the modal that shows images and PDFs), in Files and on public share pages: orbit, pan, zoom, standard views, edges, wireframe, an object tree with visibility toggles laid out like the FreeCAD model tree (groups, parts, and the inputs of each object nested below it); left-drag rotates around the point under the cursor, the wheel zooms towards it, and FreeCAD's colours, transparency and visibility.
- Links and Draft link arrays are shown (instances of their target); shapes are converted in parallel and heavy models are drawn at lower resolution while rotating or zooming; the view is fitted to everything on load; the object tree starts folded; per-face colours are shown.
- Links into other FreeCAD files are followed, if those are stored in the same folder structure (on a public link: inside the share).
- Sketches, wires and meshes are shown; the document name is the root of the object tree.
- The picture stored in the file is the thumbnail in the file list.
- The file type `application/x-extension-fcstd` is registered for `.FCStd` (install and upgrade step; files uploaded earlier get it too).
- English, German (du/Sie) texts.
- Uninstalling the app removes the file type again.
- Crafted files cannot freeze the viewer with huge link arrays, deep nesting or absurd numbers: copies, depth, linked files and conversion time are limited (fcstd-js 0.1.2).
