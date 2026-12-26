# Security

## Design

- The server never opens the 3D data: the Viewer app downloads the file as stored, and the browser reads it. Nothing
  is converted, cached or stored on the server. The server only reads one thing from the file: the picture
  `thumbnails/Thumbnail.png`, for the thumbnail in the file list (PHP `ZipArchive`, only if it starts with the PNG signature;
  a file on remote or encrypted storage is copied to a temporary file first, which is removed afterwards; files over 256 MiB are skipped, and a picture over 5 MiB inside the file is not read).
- The 3D kernel (OpenCASCADE, built to WebAssembly) and the zip/XML parsing run in the browser, the kernel in a web worker.
  A file that crashes or hangs them affects only the viewer tab. On pages that load the viewer the app adds `worker-src 'self'` to the
  Content-Security-Policy (public share pages would block the worker otherwise). Neither `unsafe-eval` nor
  `wasm-unsafe-eval` is added.
- FreeCAD files can hold Python (macros, `Part::FeaturePython`), but this app never runs it: it reads only the XML of the
  document and the BREP geometry. Names and labels from the file are inserted as text, never as HTML.
- On the server the app stores only the administrator's settings (app config: which file types open, whether the browser
  may keep files). It creates no database tables and stores no user data. Outside that it writes its entries in
  `config/mimetypemapping.json`, which are removed again when the app is uninstalled.

- A document can link to other documents. The browser downloads them with the viewer's own rights and accepts only
  `.FCStd` files below the same DAV root (the user's files, or the public share); absolute paths and `..` are refused.
  What it reads is only shown to that viewer, not sent anywhere.

## What the browser keeps

With "Keep cached models in the browser" on (the default) and HTTPS, the opened files (Cache API) and the geometry made
from them (IndexedDB) stay in the user's browser, **unencrypted**. This includes files opened through a public share link.

- The server is asked before a kept file is shown, with the user's rights: a file that was changed, deleted or unshared
  is not shown from the browser's copy.
- The app deletes both when the browser shows the login page: after logging out or when the session has expired.
  (Nextcloud itself asks browsers to clear their storage at logout, but not Chrome.)
- **Closing the browser without logging out keeps them.** Whoever can use that browser profile can read them with the
  developer tools. For confidential files on shared computers, switch the setting off.

## What this does not protect against

- A very large or crafted file can make the browser tab slow or run out of memory. Close the tab.
- The app registers a file type for everyone on the server. If the config directory is not writable, the install step
  reports it and you add the entry by hand (see README).

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting for this repository (Security → Report a vulnerability), not a public issue.
