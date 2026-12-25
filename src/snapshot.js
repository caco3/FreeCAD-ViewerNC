// SPDX-License-Identifier: AGPL-3.0-or-later
// Saves what the 3D view shows as a PNG: a button in the toolbar of the library's widget.

/**
 * @param {HTMLElement} host element the widget is mounted in
 * @param {object|null} scene the widget's FcstdScene (null without WebGL: then there is nothing to save)
 * @param {string} path path of the opened file, for the name of the picture
 * @param {string} label text of the button
 * @return {HTMLButtonElement|null} disabled until the caller enables it (once the model is loaded)
 */
export function addSaveImageButton(host, scene, path, label) {
	const toolbar = host.querySelector('.fcstd-toolbar')
	if (!scene || !toolbar) return null
	const button = document.createElement('button')
	button.type = 'button'
	button.className = 'cadviewer3d-save'
	button.textContent = label
	button.disabled = true
	button.addEventListener('click', () => {
		// The WebGL buffer is only readable right after drawing: draw and copy in one go
		scene.renderer.render(scene.scene, scene.camera)
		scene.renderer.domElement.toBlob((blob) => {
			if (!blob) return
			const link = document.createElement('a')
			link.href = URL.createObjectURL(blob)
			link.download = pictureName(path)
			link.click()
			setTimeout(() => URL.revokeObjectURL(link.href), 1000)
		}, 'image/png')
	})
	toolbar.append(button)
	return button
}

/**
 * @param {string} path e.g. CAD/wagon.FCStd
 * @return {string} e.g. wagon.png
 */
export function pictureName(path) {
	return path.split('/').pop().replace(/\.(fcstd|step|stp|stl)$/i, '') + '.png'
}
