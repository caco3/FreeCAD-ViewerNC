// SPDX-License-Identifier: AGPL-3.0-or-later
import { loadState } from '@nextcloud/initial-state'
import { translate as t } from '@nextcloud/l10n'
import { readWithProgress } from './download.js'
import { fetchFile, FILE_CACHE } from './filecache.js'
import { linkedFileUrl } from './linked.js'
import { addSaveImageButton } from './snapshot.js'
import { styleToolbar } from './toolbar.js'

// Above this size the user is asked first: the model needs a multiple of it in memory, and phones have little
const largeFile = () => window.matchMedia?.('(pointer: coarse)').matches ? 20e6 : 50e6
const mb = (bytes) => (bytes / 1e6).toFixed(1)

// What the administrator has chosen; everything is on where the server says nothing
const settings = loadState('cadviewer3d', 'settings', {})
const keepModels = settings.cache !== false
// Switched off: what was kept before goes too (the name of the database is the library's)
if (!keepModels) {
	window.indexedDB?.deleteDatabase('fcstd-js')
	window.caches?.delete(FILE_CACHE).catch(() => {})
}

/**
 * @param {HTMLElement} note where to ask
 * @param {number} size of the file in bytes
 * @param {AbortSignal} signal aborted when the viewer is closed
 * @return {Promise<boolean>} whether to load it
 */
function confirmLarge(note, size, signal) {
	note.textContent = t('cadviewer3d', 'This file is large ({size} MB). Showing it can take a while and needs a lot of memory.', { size: mb(size) })
	const button = document.createElement('button')
	button.type = 'button'
	button.textContent = t('cadviewer3d', 'Load anyway')
	button.style.cssText = 'display:block;margin:8px auto'
	note.append(button)
	return new Promise((resolve) => {
		button.addEventListener('click', () => {
			note.textContent = ''
			resolve(true)
		})
		signal.addEventListener('abort', () => resolve(false))
	})
}

// The Viewer app of Nextcloud 33-35 is written in Vue 2: a handler is a Vue 2 component. This one only
// provides an element; the view itself is the framework-free widget of fcstd-js. It, three.js and the
// OpenCASCADE WebAssembly module are loaded when the first FreeCAD file is opened.
const FcstdView = {
	name: 'FcstdView',
	// The props the Viewer app gives to its handlers; only these are used.
	props: {
		filename: { type: String, default: '' },
		source: { type: String, default: undefined },
		active: { type: Boolean, default: false },
	},
	data: () => ({ ui: null, gone: false }),
	render(h) {
		// The widget's colours follow the Nextcloud theme (light, dark, high contrast, custom colours).
		return h('div', {
			class: 'cadviewer3d-host',
			style: {
				position: 'relative',
				width: '100%',
				height: '100%',
				'--fcstd-bg': 'var(--color-main-background)',
				'--fcstd-fg': 'var(--color-main-text)',
				'--fcstd-muted': 'var(--color-text-maxcontrast)',
				'--fcstd-panel': 'var(--color-main-background)',
				'--fcstd-border': 'var(--color-border-dark)',
				'--fcstd-accent': 'var(--color-primary-element)',
				'--fcstd-accent-text': 'var(--color-primary-element-text)',
				'--fcstd-radius': 'var(--border-radius-large, 12px)',
			},
		})
	},
	async mounted() {
		// Closing the viewer stops the downloads
		this.abort = new AbortController()
		const { signal } = this.abort
		// The Viewer shows its spinner until a handler reports that it is loaded; the widget has its own progress note.
		this.$emit('update:loaded', true)
		// Dragging orbits the model; it must not swipe to the next file.
		this.$emit('update:canSwipe', false)
		const [{ mountViewer }, { default: wasmUrl }] = await Promise.all([
			import('fcstd-js/ui'),
			import('fcstd-js/wasm'),
		])
		if (this.gone) return
		const path = this.filename.replace(/^\/+/, '')
		this.ui = mountViewer(this.$el, {
			wasmUrl,
			persistentCache: keepModels,
			// Documents that the file links to are read next to it, with the same rights as the file itself
			resolve: async (linked) => {
				const url = linkedFileUrl(this.source, this.filename, linked)
				if (!url) return null
				const { response, store } = await fetchFile(url, { signal, keep: keepModels })
				if (!response.ok) return null
				const data = await response.arrayBuffer()
				store(data)
				return data
			},
			labels: {
				view: t('cadviewer3d', 'View'),
				iso: t('cadviewer3d', 'Isometric'),
				front: t('cadviewer3d', 'Front'),
				back: t('cadviewer3d', 'Back'),
				top: t('cadviewer3d', 'Top'),
				bottom: t('cadviewer3d', 'Bottom'),
				left: t('cadviewer3d', 'Left'),
				right: t('cadviewer3d', 'Right'),
				fit: t('cadviewer3d', 'Fit'),
				edges: t('cadviewer3d', 'Edges'),
				wireframe: t('cadviewer3d', 'Wireframe'),
				objects: t('cadviewer3d', 'Objects'),
				transparent: t('cadviewer3d', 'Transparent'),
				preparing: t('cadviewer3d', 'Preparing {label} ({done}/{total})'),
				convertFailed: t('cadviewer3d', 'Could not convert {label}: {message}'),
				noWebgl: t('cadviewer3d', 'WebGL is not available in this browser, so the 3D view cannot be shown. In Chrome, switch on "Use graphics acceleration when available" in the system settings and check chrome://gpu.'),
				failed: t('cadviewer3d', 'This file cannot be shown: {message}'),
				missing: t('cadviewer3d', 'Linked files not available: {files}'),
				document: t('cadviewer3d', 'Document'),
			},
		})
		styleToolbar(this.$el)
		const save = addSaveImageButton(this.$el, this.ui.scene, path, t('cadviewer3d', 'Save image'))
		// A large file takes a while to arrive: say how far it is, on top of the still empty view
		const note = document.createElement('div')
		note.className = 'cadviewer3d-download'
		note.setAttribute('role', 'status')
		note.style.cssText = 'position:absolute;left:0;right:0;top:50%;text-align:center;color:var(--color-text-maxcontrast)'
		this.$el.append(note)
		const get = async () => {
			const file = await fetchFile(this.source, { signal, keep: keepModels })
			if (!file.response.ok) throw new Error('HTTP ' + file.response.status)
			return file
		}
		try {
			let { response, cached, store } = await get()
			const size = Number(response.headers.get('content-length')) || 0
			if (size > largeFile()) {
				// drop this download while the question is open
				await response.body?.cancel()
				if (!await confirmLarge(note, size, signal)) return
				;({ response, cached, store } = await get())
			}
			const data = cached
				? await response.arrayBuffer()
				: await readWithProgress(response, (received, total) => {
						note.textContent = total
							? t('cadviewer3d', 'Downloading: {received} of {total} MB', { received: mb(received), total: mb(total) })
							: t('cadviewer3d', 'Downloading: {received} MB', { received: mb(received) })
					})
			// before the widget gets it
			store(data)
			note.remove()
			if (this.gone) return
			await this.ui.load(data, { path })
			if (save) save.disabled = false
		} catch (e) {
			if (this.gone) return
			// the widget shows the message for a broken file; this covers the download
			console.error('cadviewer3d', e)
			if (note.isConnected) note.textContent = t('cadviewer3d', 'This file cannot be shown: {message}', { message: e.message })
		}
	},
	beforeDestroy() {
		this.gone = true
		this.abort?.abort()
		this.ui?.dispose()
	},
}

// One handler for each kind of file: the Viewer refuses a whole handler if another app has one of its types already,
// and a second 3D viewer must not take FreeCAD files away from this one.
for (const [type, id, mime] of [
	['fcstd', 'cadviewer3d', 'application/x-extension-fcstd'],
	['step', 'cadviewer3d-step', 'model/step'],
	['stl', 'cadviewer3d-stl', 'model/stl'],
	['3mf', 'cadviewer3d-3mf', 'model/3mf'],
]) {
	if (settings[type] === false) continue
	window.OCA?.Viewer?.registerHandler({
		id,
		mimes: [mime],
		component: FcstdView,
		// the Viewer's light modal (like text files and PDFs) instead of the black one it uses for images
		theme: 'default',
	})
}
