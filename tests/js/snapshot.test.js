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

	it('draws the view and downloads the canvas', () => {
		const calls = []
		const scene = {
			scene: 's',
			camera: 'c',
			renderer: {
				render: (...args) => calls.push(args.join()),
				domElement: {
					toBlob: (done, type) => {
						calls.push(type)
						done(new Blob(['png']))
					},
				},
			},
		}
		URL.createObjectURL = () => 'blob:picture'
		URL.revokeObjectURL = () => {}
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function() {
			calls.push(this.download)
		})
		const button = addSaveImageButton(host(), scene, 'CAD/wagon.FCStd', 'Save image')
		expect(button.disabled).toBe(true)
		button.disabled = false
		button.click()
		expect(calls).toEqual(['s,c', 'image/png', 'wagon.png'])
		expect(click).toHaveBeenCalledOnce()
	})

	it('adds no button without WebGL', () => {
		expect(addSaveImageButton(host(), null, 'a.FCStd', 'Save image')).toBeNull()
	})
})
