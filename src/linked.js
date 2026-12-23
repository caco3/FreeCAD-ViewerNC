// SPDX-License-Identifier: AGPL-3.0-or-later
// Where to download a document that the opened file links to (App::Link into another file).

/**
 * The path of a link comes from the file and is not to be trusted. Only another .FCStd file below the same DAV root
 * as the opened file is accepted: the user's files, or on a public page the content of the share.
 *
 * @param {string} source download address of the opened file (the Viewer's "source")
 * @param {string} filename its path below the DAV root, e.g. /FreeCAD/demo.FCStd
 * @param {string} path path of the linked file below the same root, without leading slash
 * @return {string|null} address to download it from, or null if it must not be read
 */
export function linkedFileUrl(source, filename, path) {
	const parts = path.split('/')
	// a leading "/" (an absolute path on the author's computer), "..", "." and "//" are all refused
	if (parts.some((p) => p === '' || p === '.' || p === '..') || !/\.fcstd$/i.test(path)) return null
	const url = new URL(source, window.location.href)
	if (url.origin !== window.location.origin) return null
	const own = filename.split('/').filter(Boolean)
	const segments = url.pathname.split('/')
	const root = segments.slice(0, segments.length - own.length)
	try {
		if (!own.length || own.some((p, i) => decodeURIComponent(segments[root.length + i]) !== p)) return null
	} catch {
		return null
	}
	return url.origin + [...root, ...parts.map(encodeURIComponent)].join('/')
}
