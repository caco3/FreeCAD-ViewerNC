// SPDX-License-Identifier: AGPL-3.0-or-later
import { defineAsyncComponent } from 'vue'

// Registers the 3D view with the Viewer app (the modal that opens images and PDFs from the file list).
// The component, three.js and the OpenCASCADE WebAssembly module are loaded when the first FreeCAD file is opened.
const FcstdView = defineAsyncComponent(() => import('./FcstdView.vue'))

window.OCA?.Viewer?.registerHandler({
	id: 'fcstdviewer',
	mimes: ['application/x-extension-fcstd'],
	component: FcstdView,
})
