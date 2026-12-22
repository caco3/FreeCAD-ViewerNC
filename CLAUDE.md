# fcstd-viewer-nextcloud – notes for AI assistants

Nextcloud app `fcstdviewer` (namespace `OCA\FCStdViewer`): Viewer-app handler for `.FCStd`. Part of three repos:
`fcstd-js` (library: parser + three.js scene), `fcstd-viewer-web` (standalone viewer), this one (Nextcloud).
Rendering logic belongs in fcstd-js, not here; this repo only has the Nextcloud glue (`lib/`) and the Vue shell (`src/`).

- Everything runs in the browser; the server never converts or stores anything. PHP: mime type registration, thumbnail provider, CSP, script loading.
- Tooling (`tools/*.sh`, `vite.config.js`, versions from git tags, deploy) is the same as in AegisNC (`../AegisNC`); see its CLAUDE.md.
- Test VM: see `/media/data/nc-vms` (Debian VM `http://127.0.0.1:8081`). Deploy only to test VMs / the user's local cloud, never to the Hostpoint server.
- Never commit private hosts, paths or data. Fixtures are invented.
