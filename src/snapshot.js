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
		const blob = picture(scene)
		const link = document.createElement('a')
		link.href = URL.createObjectURL(blob)
		link.download = pictureName(path)
		link.click()
		setTimeout(() => URL.revokeObjectURL(link.href), 1000)
	})
	toolbar.append(button)
	return button
}

/**
 * The view as it is now, without the axes: they help to orientate on screen, they are not part of the model.
 *
 * @param {object} scene the widget's FcstdScene
 * @return {Blob} a PNG
 */
function picture(scene) {
	const { axes, renderer } = scene
	const shown = axes.visible
	axes.visible = false
	// The WebGL buffer is only readable right after drawing. toDataURL reads it then and there; toBlob reads it
	// later, and on some graphics cards faces were then missing from the picture.
	renderer.render(scene.scene, scene.camera)
	const url = renderer.domElement.toDataURL('image/png')
	axes.visible = shown
	renderer.render(scene.scene, scene.camera)
	// decoded here: the page's security policy does not allow to fetch a data: address
	const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
	return new Blob([bytes], { type: 'image/png' })
}

/**
 * @param {string} path e.g. CAD/wagon.FCStd
 * @return {string} e.g. wagon.png
 */
export function pictureName(path) {
	return path.split('/').pop().replace(/\.(fcstd|step|stp|stl|3mf)$/i, '') + '.png'
}
