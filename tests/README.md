# Tests

| What | Command | Covers |
|---|---|---|
| JavaScript | `npm test` | the Viewer handler (one for each file type, Vue 2 component, tells the Viewer it is loaded, theme variables, no Viewer app = no error), downloading with progress and the question for large files, linked files, saving the view, kept files (not downloaded again when unchanged), deleting them on the login page |
| PHP | `vendor/bin/phpunit` | settings, loading the viewer, thumbnail from the zip (picture inside, none inside, no zip, not a PNG), file type step (creates/merges `mimetypemapping.json`, idempotent, invalid JSON or unwritable config reported and left alone) |
| End to end | `tests/integration/run.sh` | everything below, in Docker (Nextcloud 35 with the packed app; `NC_VERSION=33` or `34` for the older ones); GitHub CI runs all three |
| Variants | `ENCRYPTION=1 tests/integration/run.sh`, `BROWSER=firefox tests/integration/run.sh`, `tests/integration/upgrade.sh` | everything with server-side encryption; the browser test in Firefox; the switch from a FreeCADViewerNC release (`FROM`, default `v0.2.0`) followed by the API checks |
| API | `tests/integration/api.mjs` (started by `run.sh`) | `.FCStd` files get the FreeCAD type (also upper case, also when uploaded later), thumbnail is the stored 64 × 64 picture, none for files without picture or no zip, file delivered unchanged, Viewer handler loaded on the Files page and on public share pages |
| Browser | `NC_URL=… NC_USER=… NC_PASS=… DIR=/FreeCAD node tests/ui/smoke.mjs` | thumbnail in the file list, click opens the 3D view in the Viewer (software WebGL in headless Chrome), tree follows the groups, default visibility from the file, hidden object switched on, view saved as PNG, touch turns and zooms (Chrome), no errors or CSP violations |
| Settings | `tests/ui/settings.mjs` (started by `run.sh`) | the administration page, switched off file types, files and models kept in the browser, an unchanged file not downloaded again, deleted when switched off and after logging out |

The library has its own tests (parser, tessellation with the real OpenCASCADE module): `fcstd-js`.

## End to end

`tests/integration/run.sh` packs the app, starts `nextcloud:${NC_VERSION:-35}-apache` (SQLite) on http://localhost:8091 and runs `setup.sh` in it:
user `alice` with the fixtures of `tests/fixtures` in `/FreeCAD`. Results, screenshots and (on failure) the logs land in
`tests/integration/results/`.

- Needs Docker, Node, Chrome or Chromium (`CHROME=/path/to/chrome`, default `/usr/bin/google-chrome`) and `fcstd-js` next to this repository (`tools/fetch-lib.sh`).
- `KEEP=1` leaves the container running (log in as `alice` / `Test-alice-2026`); `SKIP_PACKAGE=1` reuses `build/cadviewer3d`; `CADVIEWER3D_IT_PORT` changes the port.

## Browser test against another Nextcloud

Needs the app enabled and `tests/fixtures/demo.FCStd` in the user's files (folder `DIR`). It only reads; it does not change settings.
Without `SHOTS` the screenshots go to `build/shots`. The test VM's login form cannot be driven headless: the test logs in with basic auth once.
