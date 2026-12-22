// SPDX-License-Identifier: AGPL-3.0-or-later
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@nextcloud/l10n', () => ({ translate: (app, text) => text }))

describe('Viewer handler', () => {
	let handlers
	beforeEach(async () => {
		vi.resetModules()
		handlers = []
		window.OCA = { Viewer: { registerHandler: (h) => handlers.push(h) } }
		await import('../../src/main.js')
	})

	it('registers the FreeCAD file type', () => {
		expect(handlers).toHaveLength(1)
		expect(handlers[0].id).toBe('freecadviewernc')
		expect(handlers[0].theme).toBe('default')
		expect(handlers[0].mimes).toEqual(['application/x-extension-fcstd'])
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

describe('without the Viewer app', () => {
	it('does nothing', async () => {
		vi.resetModules()
		window.OCA = undefined
		await expect(import('../../src/main.js')).resolves.toBeTruthy()
	})
})
