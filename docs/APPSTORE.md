# Publishing on the Nextcloud App Store

Steps from the [App Store developer guide](https://nextcloudappstore.readthedocs.io/en/latest/developer.html).
Steps 0–3 are done once by the maintainer; after that every release is published by pushing a tag.

## Already in place

- `appinfo/info.xml` validates against the [App Store schema](https://apps.nextcloud.com/schema/apps/info.xsd)
  (checked in CI and before each release): SPDX licence `AGPL-3.0-or-later`, author, categories (multimedia, files),
  website, bug tracker, repository, screenshots (HTTPS, each under 2 MiB), Nextcloud 33–35, PHP 8.2+ with the zip extension (`<lib>zip</lib>`).
- `CHANGELOG.md` in Keep a Changelog format; the App Store imports the `## <version>` entry of each release.
- `SECURITY.md` for private vulnerability reports.
- Release archive `freecadviewernc-<version>.tar.gz` with a single top-level folder `freecadviewernc/` (`tools/package.sh`),
  without `.git`, `node_modules`, sources or tests.
- The app stores no settings and creates no tables; the only change outside the app folder is its entry in
  `config/mimetypemapping.json` (the file type of `.FCStd`), which the uninstall repair step
  (`OCA\FreeCADViewerNC\Migration\UnregisterMimeType`) removes, as the App Store rules require.
- The licence texts of the bundled libraries (OpenCASCADE, occt-import-js, three.js, JSZip) are in `licenses/`.
- The name does not contain "Nextcloud" (App Store rule).
- The repository is public, so the screenshot URLs and release downloads work.

## 0. Name (once, before the first submission)

The app name and ID contain "FCStd", the file extension of FreeCAD, and "NC" for Nextcloud. The FreeCAD project is not
involved; the README and the App Store description say so. The App ID cannot be changed after registration.

## 1. Certificate (once)

```sh
mkdir -p ~/.nextcloud/certificates && cd ~/.nextcloud/certificates
openssl req -nodes -newkey rsa:4096 -keyout freecadviewernc.key -out freecadviewernc.csr -subj "/CN=freecadviewernc"
```

Keep `freecadviewernc.key` secret and never commit it. Submit `freecadviewernc.csr` at
https://apps.nextcloud.com/developer/apps/submit (App ID `freecadviewernc`, repository https://github.com/caco3/FreeCADViewerNC).
This opens a pull request on [nextcloud/app-certificate-requests](https://github.com/nextcloud/app-certificate-requests).
After it is merged, save the signed certificate as `~/.nextcloud/certificates/freecadviewernc.crt`.

## 2. Register the app (once)

```sh
echo -n "freecadviewernc" | openssl dgst -sha512 -sign ~/.nextcloud/certificates/freecadviewernc.key | openssl base64
```

Paste the certificate and this signature at https://apps.nextcloud.com/developer/apps/new.

## 3. Each release

The version is never written by hand: `tools/version.sh` takes it from the last git tag `vX.Y.Z`, and
`tools/package.sh` writes it into the packed `appinfo/info.xml` (the repository keeps `0.0.0`). Builds between
tags get `X.Y.Z-<commits since the tag>` in `info.xml` (Nextcloud sees them as newer than `X.Y.Z`) and the
archive name `freecadviewernc-X.Y.Z+<commits>-<hash>.tar.gz`.

Before changing the texts in `appinfo/info.xml`: `tools/preview-appinfo.py --open` shows name, summary and description
(English and German) as a page. The store checks `info.xml` only when a release is uploaded, and takes the listing from it.

The release is built with the library version in `FCSTD_JS_REF`, not with your local `../fcstd-js`: tag and push
`fcstd-js` first, write that tag into `FCSTD_JS_REF`, and commit.

1. Rename `## [Unreleased]` in `CHANGELOG.md` to `## <version> – <date>` (and start a new empty `[Unreleased]`);
   the Release workflow refuses a tag without that section.
2. Run the tests: `npm test`, `vendor/bin/phpunit` and `tests/integration/run.sh` (see `tests/README.md`).
3. Commit, then `git tag -a v<version> -m "FreeCADViewerNC <version>" && git push origin v<version>`.

The Release workflow (`.github/workflows/release.yml`) runs the tests, validates `info.xml`, checks that the tag
is the version of the commit and has a CHANGELOG section, builds the archive, validates the packed `info.xml` and creates the GitHub release with the changelog entry.

## 4. Upload to the App Store (started by hand)

Once, in GitHub → Settings → Secrets and variables → Actions, add the repository secrets:

- `APP_PRIVATE_KEY`: the content of `freecadviewernc.key`
- `APPSTORE_TOKEN`: the API token from https://apps.nextcloud.com/account/token

Then for each release: GitHub → Actions → **App Store** → *Run workflow*, enter the tag (e.g. `v0.2.0`).
The workflow (`.github/workflows/appstore.yml`) downloads the archive of that GitHub release, checks that
its `info.xml` has the tag's version, signs exactly that file and registers its download link on the App Store.
From the command line: `gh workflow run appstore.yml -R caco3/FreeCADViewerNC -f tag=v0.2.0`.

Without the workflow: sign exactly the archive attached to the GitHub release (a local build has different bytes):

```sh
gh release download v<version> -R caco3/FreeCADViewerNC -p 'freecadviewernc-*.tar.gz' -D /tmp/freecadviewernc-release
openssl dgst -sha512 -sign ~/.nextcloud/certificates/freecadviewernc.key /tmp/freecadviewernc-release/freecadviewernc-<version>.tar.gz | openssl base64 -A
```

At https://apps.nextcloud.com/developer/apps/releases/new enter the download link of that archive
(`https://github.com/caco3/FreeCADViewerNC/releases/download/v<version>/freecadviewernc-<version>.tar.gz`) and the signature.

After the first release is listed, add the store link (https://apps.nextcloud.com/apps/freecadviewernc) and
`php occ app:install freecadviewernc` to the README's *Install* section.
