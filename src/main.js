// SPDX-License-Identifier: AGPL-3.0-or-later
import { translate as t } from '@nextcloud/l10n'
import { linkedFileUrl } from './linked.js'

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
			class: 'freecadviewernc-host',
			style: {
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
			// Documents that the file links to are read next to it, with the same rights as the file itself
			resolve: async (linked) => {
				const url = linkedFileUrl(this.source, this.filename, linked)
				const response = url && await fetch(url, { credentials: 'same-origin' })
				return response?.ok ? response.arrayBuffer() : null
			},
			labels: {
				view: t('freecadviewernc', 'View'),
				iso: t('freecadviewernc', 'Isometric'),
				front: t('freecadviewernc', 'Front'),
				back: t('freecadviewernc', 'Back'),
				top: t('freecadviewernc', 'Top'),
				bottom: t('freecadviewernc', 'Bottom'),
				left: t('freecadviewernc', 'Left'),
				right: t('freecadviewernc', 'Right'),
				fit: t('freecadviewernc', 'Fit'),
				edges: t('freecadviewernc', 'Edges'),
				wireframe: t('freecadviewernc', 'Wireframe'),
				objects: t('freecadviewernc', 'Objects'),
				preparing: t('freecadviewernc', 'Preparing {label} ({done}/{total})'),
				convertFailed: t('freecadviewernc', 'Could not convert {label}: {message}'),
				noWebgl: t('freecadviewernc', 'WebGL is not available in this browser, so the 3D view cannot be shown. In Chrome, switch on "Use graphics acceleration when available" in the system settings and check chrome://gpu.'),
				failed: t('freecadviewernc', 'This file cannot be shown: {message}'),
				missing: t('freecadviewernc', 'Linked files not available: {files}'),
				document: t('freecadviewernc', 'Document'),
			},
		})
		try {
			const response = await fetch(this.source, { credentials: 'same-origin' })
			if (!response.ok) throw new Error('HTTP ' + response.status)
			await this.ui.load(await response.arrayBuffer(), { path })
		} catch (e) {
			// the widget shows the message for a broken file; this covers the download
			console.error('freecadviewernc', e)
		}
	},
	beforeDestroy() {
		this.gone = true
		this.ui?.dispose()
	},
}

window.OCA?.Viewer?.registerHandler({
	id: 'freecadviewernc',
	mimes: ['application/x-extension-fcstd'],
	component: FcstdView,
	// the Viewer's light modal (like text files and PDFs) instead of the black one it uses for images
	theme: 'default',
})
