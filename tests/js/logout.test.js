// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('login page', () => {
	afterEach(() => vi.unstubAllGlobals())

	it('deletes the kept files and models', async () => {
		const caches = { delete: vi.fn(async () => true) }
		const indexedDB = { deleteDatabase: vi.fn() }
		vi.stubGlobal('caches', caches)
		vi.stubGlobal('indexedDB', indexedDB)
		await import('../../src/logout.js')
		expect(caches.delete).toHaveBeenCalledWith('cadviewer3d-files')
		expect(indexedDB.deleteDatabase).toHaveBeenCalledWith('fcstd-js')
	})
})
