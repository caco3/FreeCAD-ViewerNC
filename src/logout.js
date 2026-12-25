// SPDX-License-Identifier: AGPL-3.0-or-later
// Loaded on the login page only, which is what follows a logout or an expired session: what the viewer kept in this
// browser goes. Nextcloud asks browsers to clear their storage at logout, but not Chrome.
import { FILE_CACHE } from './filecache.js'

window.caches?.delete(FILE_CACHE).catch(() => {})
// the name of the database is the library's
window.indexedDB?.deleteDatabase('fcstd-js')
