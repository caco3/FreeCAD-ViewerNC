// SPDX-License-Identifier: AGPL-3.0-or-later
import { translate as t } from '@nextcloud/l10n'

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
		return h('div', { class: 'fcstdviewer-host', style: { width: '100%', height: '100%' } })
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
		this.ui = mountViewer(this.$el, {
			wasmUrl,
			labels: {
				view: t('fcstdviewer', 'View'),
				iso: t('fcstdviewer', 'Isometric'),
				front: t('fcstdviewer', 'Front'),
				back: t('fcstdviewer', 'Back'),
				top: t('fcstdviewer', 'Top'),
				bottom: t('fcstdviewer', 'Bottom'),
				left: t('fcstdviewer', 'Left'),
				right: t('fcstdviewer', 'Right'),
				fit: t('fcstdviewer', 'Fit'),
				edges: t('fcstdviewer', 'Edges'),
				wireframe: t('fcstdviewer', 'Wireframe'),
				objects: t('fcstdviewer', 'Objects'),
				preparing: t('fcstdviewer', 'Preparing {label} ({done}/{total})'),
				failed: t('fcstdviewer', 'This file cannot be shown: {message}'),
			},
		})
		try {
			const response = await fetch(this.source, { credentials: 'same-origin' })
			if (!response.ok) throw new Error('HTTP ' + response.status)
			await this.ui.load(await response.arrayBuffer())
		} catch (e) {
			// the widget shows the message for a broken file; this covers the download
			console.error('fcstdviewer', e)
		}
	},
	beforeDestroy() {
		this.gone = true
		this.ui?.dispose()
	},
}

window.OCA?.Viewer?.registerHandler({
	id: 'fcstdviewer',
	mimes: ['application/x-extension-fcstd'],
	component: FcstdView,
})
