// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchFile } from '../../src/filecache.js'

const url = 'https://cloud.example.org/remote.php/dav/files/alice/a.step'
const signal = new AbortController().signal
const answer = (bytes, status = 200, etag = '"1"') => new Response(bytes ? new Uint8Array(bytes) : null, { status, headers: { etag } })

/** Enough of the Cache API: entries in the order they were put */
function fakeCaches() {
	const entries = new Map()
	const cache = {
		match: async (key) => entries.get(key)?.clone(),
		put: async (key, response) => entries.set(key, response),
		delete: async (key) => entries.delete(key),
		keys: async () => [...entries.keys()],
	}
	return { entries, open: async () => cache }
}

async function open(keep = true, address = url) {
	const { response, cached, store } = await fetchFile(address, { signal, keep })
	const data = response.ok ? await response.arrayBuffer() : null
	if (data) await store(data)
	return { status: response.status, cached, bytes: data && [...new Uint8Array(data)] }
}

describe('kept files', () => {
	let caches

	beforeEach(() => {
		caches = fakeCaches()
		vi.stubGlobal('caches', caches)
		vi.stubGlobal('fetch', vi.fn(async () => answer([1, 2, 3])))
	})

	afterEach(() => vi.unstubAllGlobals())

	it('does not download an unchanged file again', async () => {
		await open()
		fetch.mockResolvedValueOnce(answer(null, 304))
		expect(await open()).toEqual({ status: 200, cached: true, bytes: [1, 2, 3] })
		expect(fetch).toHaveBeenLastCalledWith(url, { credentials: 'same-origin', signal, headers: { 'If-None-Match': '"1"' } })
	})

	it('takes the new content of a changed file', async () => {
		await open()
		fetch.mockResolvedValueOnce(answer([4], 200, '"2-gzip"'))
		expect(await open()).toEqual({ status: 200, cached: false, bytes: [4] })
		expect(caches.entries.get(url).headers.get('etag')).toBe('"2"')
	})

	it('shows nothing it kept of a file that is gone or no longer allowed', async () => {
		await open()
		fetch.mockResolvedValueOnce(answer(null, 404))
		expect((await open()).status).toBe(404)
		expect(caches.entries.size).toBe(0)
	})

	it('keeps nothing when switched off, or without an ETag', async () => {
		await open(false)
		fetch.mockResolvedValueOnce(new Response(new Uint8Array([1])))
		await open()
		expect(caches.entries.size).toBe(0)
	})

	it('lets the oldest go when it is full', async () => {
		for (const name of ['old', 'new']) caches.entries.set(name, new Response('', { headers: { 'content-length': '300000000' } }))
		await open()
		expect([...caches.entries.keys()]).toEqual(['new', url])
	})
})
