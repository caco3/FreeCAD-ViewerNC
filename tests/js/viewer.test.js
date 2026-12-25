// SPDX-License-Identifier: AGPL-3.0-or-later
// The Viewer component from mounting to closing, with the widget of the library replaced by a stub.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@nextcloud/l10n', () => ({ translate: (app, text) => text }))
const ui = { load: vi.fn(), dispose: vi.fn() }
const mountViewer = vi.fn(() => ui)
vi.mock('fcstd-js/ui', () => ({ mountViewer }))
vi.mock('fcstd-js/wasm', () => ({ default: '/occt.wasm' }))

const root = window.location.origin + '/remote.php/dav/files/alice'
const file = (bytes, status = 200) => new Response(status === 200 ? new Uint8Array(bytes) : null, { status })

describe('Viewer component', () => {
	let component
	let context
	const mount = () => component.mounted.call(context)
	const note = () => context.$el.querySelector('.freecadviewernc-download')

	beforeEach(async () => {
		vi.resetModules()
		vi.clearAllMocks()
		window.OCA = {
			Viewer: {
				registerHandler(handler) {
					component = handler.component
				},
			},
		}
		await import('../../src/main.js')
		// in the document, as in the Viewer
		const host = document.body.appendChild(document.createElement('div'))
		context = { $emit: vi.fn(), $el: host, gone: false, ui: null, source: root + '/CAD/wagon.FCStd', filename: '/CAD/wagon.FCStd' }
		vi.stubGlobal('fetch', vi.fn(async () => file([1, 2, 3])))
		vi.spyOn(console, 'error').mockImplementation(() => {})
	})

	afterEach(() => {
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
		document.body.replaceChildren()
	})

	it('downloads the file and hands it to the widget with its path', async () => {
		await mount()
		expect(fetch).toHaveBeenCalledWith(context.source, { credentials: 'same-origin', signal: context.abort.signal })
		const [data, options] = ui.load.mock.calls[0]
		expect([...new Uint8Array(data)]).toEqual([1, 2, 3])
		expect(options).toEqual({ path: 'CAD/wagon.FCStd' })
		expect(note()).toBeNull()
	})

	it('reads linked documents next to the file and refuses other paths', async () => {
		await mount()
		const { resolve } = mountViewer.mock.calls[0][1]
		fetch.mockClear()
		expect(await resolve('CAD/axle.FCStd')).toBeInstanceOf(ArrayBuffer)
		expect(fetch).toHaveBeenCalledWith(root + '/CAD/axle.FCStd', { credentials: 'same-origin', signal: context.abort.signal })
		fetch.mockClear()
		expect(await resolve('../bob/secret.FCStd')).toBeNull()
		expect(fetch).not.toHaveBeenCalled()
		fetch.mockResolvedValueOnce(file([], 404))
		expect(await resolve('CAD/gone.FCStd')).toBeNull()
	})

	it('says so when the file cannot be downloaded', async () => {
		fetch.mockResolvedValueOnce(file([], 404))
		await mount()
		expect(ui.load).not.toHaveBeenCalled()
		expect(note().textContent).toContain('This file cannot be shown')
	})

	it('does not load a file that arrives after the viewer was closed', async () => {
		let arrive
		fetch.mockReturnValueOnce(new Promise((resolve) => {
			arrive = resolve
		}))
		const mounted = mount()
		await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
		component.beforeDestroy.call(context)
		arrive(file([1]))
		await mounted
		expect(ui.dispose).toHaveBeenCalled()
		expect(ui.load).not.toHaveBeenCalled()
	})

	it('does not build the widget when it is closed while the library is still loading', async () => {
		const mounted = mount()
		component.beforeDestroy.call(context)
		await mounted
		expect(mountViewer).not.toHaveBeenCalled()
		expect(fetch).not.toHaveBeenCalled()
	})

	it('stops the download when it is closed', async () => {
		fetch.mockImplementationOnce((url, { signal }) => new Promise((resolve, reject) => {
			signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
		}))
		const mounted = mount()
		await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
		component.beforeDestroy.call(context)
		await mounted
		expect(context.abort.signal.aborted).toBe(true)
		expect(console.error).not.toHaveBeenCalled()
		expect(ui.load).not.toHaveBeenCalled()
	})

	const large = () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-length': '60000000' } })

	it('asks before loading a large file', async () => {
		fetch.mockResolvedValueOnce(large())
		const mounted = mount()
		await vi.waitFor(() => expect(note()?.querySelector('button')).toBeTruthy())
		expect(ui.load).not.toHaveBeenCalled()
		expect(note().textContent).toContain('This file is large')
		note().querySelector('button').click()
		await mounted
		expect(fetch).toHaveBeenCalledTimes(2)
		expect(ui.load).toHaveBeenCalled()
	})

	it('does not load a large file when it is closed instead', async () => {
		fetch.mockResolvedValueOnce(large())
		const mounted = mount()
		await vi.waitFor(() => expect(note()?.querySelector('button')).toBeTruthy())
		component.beforeDestroy.call(context)
		await mounted
		expect(fetch).toHaveBeenCalledTimes(1)
		expect(ui.load).not.toHaveBeenCalled()
	})
})
