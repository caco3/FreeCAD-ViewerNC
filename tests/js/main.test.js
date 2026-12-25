// SPDX-License-Identifier: AGPL-3.0-or-later
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@nextcloud/l10n', () => ({ translate: (app, text) => text }))
let state = {}
vi.mock('@nextcloud/initial-state', () => ({ loadState: (app, key, fallback) => state ?? fallback }))

describe('Viewer handler', () => {
	let handlers
	beforeEach(async () => {
		vi.resetModules()
		handlers = []
		window.OCA = { Viewer: { registerHandler: (h) => handlers.push(h) } }
		await import('../../src/main.js')
	})

	it('registers a handler for each file type', () => {
		expect(handlers.map((h) => [h.id, ...h.mimes])).toEqual([
			['cadviewer3d', 'application/x-extension-fcstd'],
			['cadviewer3d-step', 'model/step'],
			['cadviewer3d-stl', 'model/stl'],
			['cadviewer3d-3mf', 'model/3mf'],
		])
		expect(handlers.every((h) => h.theme === 'default' && h.component === handlers[0].component)).toBe(true)
	})

	it('is a Vue 2 component (the Viewer app is Vue 2): render function and props, no template', () => {
		const c = handlers[0].component
		expect(typeof c.render).toBe('function')
		expect(Object.keys(c.props)).toEqual(expect.arrayContaining(['filename', 'source', 'active']))
	})

	it('tells the Viewer that it is loaded and must not be swiped away', async () => {
		const c = handlers[0].component
		const emitted = []
		const ctx = { $emit: (...a) => emitted.push(a), gone: false, $el: document.createElement('div'), source: undefined }
		// The widget itself (three.js, WebGL) is not loaded here: stop after the first two events.
		c.mounted.call(ctx).catch(() => {})
		expect(emitted).toEqual([['update:loaded', true], ['update:canSwipe', false]])
	})

	it('follows the Nextcloud theme through the widget colour variables', () => {
		const vnode = handlers[0].component.render((tag, data) => ({ tag, data }))
		expect(vnode.data.style['--fcstd-bg']).toBe('var(--color-main-background)')
		expect(vnode.data.style['--fcstd-accent']).toBe('var(--color-primary-element)')
	})
})

describe('what the administrator switched off', () => {
	let handlers, deleteDatabase
	const load = async (chosen) => {
		vi.resetModules()
		state = chosen
		handlers = []
		deleteDatabase = vi.fn()
		window.indexedDB = { deleteDatabase }
		window.OCA = { Viewer: { registerHandler: (h) => handlers.push(h.id) } }
		await import('../../src/main.js')
		state = {}
	}

	it('registers no handler for that file type', async () => {
		await load({ fcstd: true, step: false, stl: false, '3mf': false, cache: true })
		expect(handlers).toEqual(['cadviewer3d'])
		await load({ fcstd: false, step: true, stl: true, '3mf': false, cache: true })
		expect(handlers).toEqual(['cadviewer3d-step', 'cadviewer3d-stl'])
	})

	it('deletes the kept models when the cache is off, and only then', async () => {
		await load({ cache: true })
		expect(deleteDatabase).not.toHaveBeenCalled()
		await load({ cache: false })
		expect(deleteDatabase).toHaveBeenCalledWith('fcstd-js')
	})
})

describe('without the Viewer app', () => {
	it('does nothing', async () => {
		vi.resetModules()
		window.OCA = undefined
		await expect(import('../../src/main.js')).resolves.toBeTruthy()
	})
})
