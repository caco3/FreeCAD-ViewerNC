// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addSaveImageButton, pictureName } from '../../src/snapshot.js'

describe('saving the view as a picture', () => {
	afterEach(() => vi.restoreAllMocks())

	const host = () => {
		const el = document.createElement('div')
		el.innerHTML = '<div class="fcstd-toolbar"></div>'
		return el
	}

	it('names the picture after the file', () => {
		expect(pictureName('CAD/wagon.FCStd')).toBe('wagon.png')
		expect(pictureName('Box Assembly.fcstd')).toBe('Box Assembly.png')
		expect(pictureName('a/stool.STEP')).toBe('stool.png')
		expect(pictureName('plate.stl')).toBe('plate.png')
	})

	it('draws the view without the axes and downloads the canvas', () => {
		const calls = []
		const scene = {
			scene: 's',
			camera: 'c',
			axes: { visible: true },
			renderer: {
				render: (...args) => calls.push(args.join() + (scene.axes.visible ? ' axes' : '')),
				domElement: {
					toDataURL: (type) => {
						calls.push(type)
						return 'data:image/png;base64,' + btoa('png')
					},
				},
			},
		}
		let blob
		URL.createObjectURL = (b) => {
			blob = b
			return 'blob:picture'
		}
		URL.revokeObjectURL = () => {}
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function() {
			calls.push(this.download)
		})
		const button = addSaveImageButton(host(), scene, 'CAD/wagon.FCStd', 'Save image')
		expect(button.disabled).toBe(true)
		button.disabled = false
		button.click()
		// the picture is taken without the axes, the screen gets them back
		expect(calls).toEqual(['s,c', 'image/png', 's,c axes', 'wagon.png'])
		expect(scene.axes.visible).toBe(true)
		expect([blob.type, blob.size]).toEqual(['image/png', 3])
		expect(click).toHaveBeenCalledOnce()
	})

	it('adds no button without WebGL', () => {
		expect(addSaveImageButton(host(), null, 'a.FCStd', 'Save image')).toBeNull()
	})
})
