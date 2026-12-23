// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest'
import { linkedFileUrl } from '../../src/linked.js'

const root = window.location.origin + '/remote.php/dav/files/alice'
const source = root + '/My%20CAD/wagon.FCStd'
const url = (path) => linkedFileUrl(source, '/My CAD/wagon.FCStd', path)

describe('linked documents', () => {
	it('are downloaded from the same DAV root, encoded', () => {
		expect(url('My CAD/parts/Wheel #1.FCStd')).toBe(root + '/My%20CAD/parts/Wheel%20%231.FCStd')
		expect(url('library/axle.fcstd')).toBe(root + '/library/axle.fcstd')
	})

	it.each([
		'../secret.FCStd', 'a/../../b.FCStd', './a.FCStd', '/home/someone/a.FCStd', 'a//b.FCStd', 'notes.txt', '',
	])('are refused for the path "%s"', (path) => {
		expect(url(path)).toBeNull()
	})

	it('are refused for another server', () => {
		expect(linkedFileUrl('https://example.org/dav/a.FCStd', '/a.FCStd', 'b.FCStd')).toBeNull()
	})

	it('are refused when the address does not end with the file name', () => {
		expect(linkedFileUrl(root + '/other.FCStd', '/a.FCStd', 'b.FCStd')).toBeNull()
	})
})
