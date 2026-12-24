// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it, vi } from 'vitest'
import { readWithProgress } from '../../src/download.js'

const response = (headers, ...chunks) => ({
	headers: new Headers(headers),
	body: new ReadableStream({
		start(c) {
			chunks.forEach((chunk) => c.enqueue(new Uint8Array(chunk)))
			c.close()
		},
	}),
})

describe('download with progress', () => {
	it('reports each part and returns the whole file', async () => {
		const progress = vi.fn()
		const data = await readWithProgress(response({ 'content-length': '5' }, [1, 2], [3, 4, 5]), progress)
		expect([...new Uint8Array(data)]).toEqual([1, 2, 3, 4, 5])
		expect(progress.mock.calls).toEqual([[2, 5], [5, 5]])
	})

	it('gives no total when the response is compressed or longer than announced', async () => {
		const progress = vi.fn()
		await readWithProgress(response({ 'content-length': '3', 'content-encoding': 'gzip' }, [1, 2]), progress)
		await readWithProgress(response({ 'content-length': '1' }, [1, 2]), progress)
		expect(progress.mock.calls).toEqual([[2, 0], [2, 0]])
	})
})
