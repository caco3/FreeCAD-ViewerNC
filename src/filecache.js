// SPDX-License-Identifier: AGPL-3.0-or-later
// Keeps downloaded files in the browser and asks the server whether they have changed (their ETag): an unchanged file
// is not downloaded again. The server is asked every time, so a file that was changed, deleted or unshared is never
// shown from here.

export const FILE_CACHE = 'cadviewer3d-files'
const MAX_FILE = 200e6
const MAX_TOTAL = 512e6

/**
 * @param {string} url of the file
 * @param {object} options
 * @param {AbortSignal} options.signal
 * @param {boolean} options.keep whether files may be kept
 * @return {Promise<{response: Response, cached: boolean, store: (data: ArrayBuffer) => Promise<void>}>} store() keeps
 *   what was read from the response; call it before the data is handed on
 */
export async function fetchFile(url, { signal, keep }) {
	// only there with HTTPS
	const cache = keep ? await window.caches?.open(FILE_CACHE).catch(() => null) : null
	const hit = await cache?.match(url).catch(() => undefined)
	const init = { credentials: 'same-origin', signal }
	if (hit) init.headers = { 'If-None-Match': hit.headers.get('etag') }
	const response = await fetch(url, init)
	if (hit && response.status === 304) return { response: hit, cached: true, store: async () => {} }
	// changed, gone or not allowed any more
	if (hit) await cache.delete(url).catch(() => {})
	return { response, cached: false, store: (data) => keepFile(cache, url, response, data) }
}

async function keepFile(cache, url, response, data) {
	// a compressing web server marks the ETag, Nextcloud compares the unmarked one
	const etag = response.headers.get('etag')?.replace(/-(gzip|br)"$/, '"')
	if (!cache || !etag || response.status !== 200 || data.byteLength > MAX_FILE) return
	// copies the data now: the caller may give it away
	const copy = new Response(data, { headers: { etag, 'content-length': String(data.byteLength) } })
	try {
		// the oldest make room
		const keys = await cache.keys()
		const sizes = await Promise.all(keys.map(async (key) => Number((await cache.match(key))?.headers.get('content-length')) || 0))
		let total = sizes.reduce((sum, size) => sum + size, data.byteLength)
		for (let i = 0; i < keys.length && total > MAX_TOTAL; i++) {
			await cache.delete(keys[i])
			total -= sizes[i]
		}
		await cache.put(url, copy)
	} catch (e) {
		// a full or unavailable cache only costs speed
		console.warn('cadviewer3d: the file was not kept', e)
	}
}
