// SPDX-License-Identifier: AGPL-3.0-or-later
// Checks against the integration Nextcloud (tests/integration/run.sh): file type, thumbnails, the Viewer handler
// script on the Files page and on public share pages, files delivered unchanged.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const NC = process.env.NC_URL || `http://localhost:${process.env.CADVIEWER3D_IT_PORT || 8091}`
const ALICE = ['alice', 'Test-alice-2026']
let failures = 0
const check = (ok, what, detail = '') => {
	console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !detail ? '' : ` (${detail})`))
	if (!ok) failures++
}
const auth = ([u, p]) => 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64')
const dav = (path, init = {}) => fetch(`${NC}/remote.php/dav/files/alice/${path}`, { ...init, headers: { Authorization: auth(ALICE), ...init.headers } })

/** File id and content type of the files in /FreeCAD. */
async function listing() {
	const res = await dav('FreeCAD/', {
		method: 'PROPFIND',
		headers: { Depth: '1' },
		body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop><d:getcontenttype/><oc:fileid/></d:prop></d:propfind>',
	})
	const xml = await res.text()
	const files = {}
	for (const m of xml.matchAll(/<d:href>[^<]*\/FreeCAD\/([^<]+)<\/d:href>[\s\S]*?<\/d:response>/g)) {
		files[m[1]] = {
			id: /<oc:fileid>(\d+)</.exec(m[0])?.[1],
			type: /<d:getcontenttype>([^<]*)</.exec(m[0])?.[1],
		}
	}
	return files
}

const files = await listing()
for (const name of ['demo.FCStd', 'nothumb.FCStd', 'broken.FCStd']) {
	check(files[name]?.type === 'application/x-extension-fcstd', `${name} has the FreeCAD file type`, files[name]?.type)
}

for (const [name, type] of [['assembly.step', 'model/step'], ['plate.stl', 'model/stl'], ['blocks.3mf', 'model/3mf']]) {
	check(files[name]?.type === type, `${name} has the type ${type}`, files[name]?.type)
}

// A file uploaded now gets the type too (and one uploaded under another case)
const upload = await dav('FreeCAD/UPPER.FCSTD', { method: 'PUT', body: readFileSync(join(HERE, '../fixtures/demo.FCStd')) })
check(upload.status === 201, 'upload of another .FCSTD file works', `HTTP ${upload.status}`)
check((await listing())['UPPER.FCSTD']?.type === 'application/x-extension-fcstd', 'the file type does not depend on the case of the extension')

// Thumbnails: the picture inside the file
const preview = (id) => fetch(`${NC}/index.php/core/preview?fileId=${id}&x=128&y=128&a=1`, { headers: { Authorization: auth(ALICE) } })
const thumb = await preview(files['demo.FCStd'].id)
const png = Buffer.from(await thumb.arrayBuffer())
check(thumb.status === 200 && thumb.headers.get('content-type') === 'image/png' && png.subarray(1, 4).toString() === 'PNG', 'the thumbnail of demo.FCStd is a PNG', `HTTP ${thumb.status}`)
check(png.length >= 24 && png.readUInt32BE(16) === 64 && png.readUInt32BE(20) === 64, 'the thumbnail is the picture stored in the file (64 x 64, not scaled up)')
check((await preview(files['blocks.3mf'].id)).status === 200, 'the thumbnail of blocks.3mf is the picture stored in it')
check((await preview(files['nothumb.FCStd'].id)).status !== 200, 'no thumbnail for a file without picture (generic icon)')
check((await preview(files['broken.FCStd'].id)).status !== 200, 'no thumbnail for a file that is no zip')

// The server delivers the file as it is stored
const original = readFileSync(join(HERE, '../fixtures/demo.FCStd'))
const download = await dav('FreeCAD/demo.FCStd')
check(Number(download.headers.get('content-length')) === original.length, 'the download says its size (the warning for large files needs it)', download.headers.get('content-length'))
const back = Buffer.from(await download.arrayBuffer())
check(Buffer.compare(original, back) === 0, 'the file is delivered unchanged')

// The Viewer handler is loaded on the Files page ...
const page = await fetch(`${NC}/index.php/apps/files/files`, { headers: { Authorization: auth(ALICE) }, redirect: 'manual' })
const html = await page.text()
check(/apps\/cadviewer3d\/js\/cadviewer3d-main\.mjs/.test(html), 'the Files page loads the FreeCAD handler')

const state = (text) => {
	const value = /id="initial-state-cadviewer3d-settings" value="([^"]*)"/.exec(text)?.[1]
	return value ? Buffer.from(value, 'base64').toString() : ''
}
check(state(html) === '{"fcstd":true,"step":true,"stl":true,"3mf":true,"cache":true}', 'at first every file type and the browser cache are on', state(html))

// ... and on a public share page
const share = await fetch(`${NC}/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json`, {
	method: 'POST',
	headers: { Authorization: auth(ALICE), 'OCS-APIRequest': 'true', 'Content-Type': 'application/x-www-form-urlencoded' },
	body: 'path=/FreeCAD/demo.FCStd&shareType=3&permissions=1',
})
const token = (await share.json()).ocs?.data?.token
check(!!token, 'a public link to demo.FCStd can be created', `HTTP ${share.status}`)
if (token) {
	const publicPage = await fetch(`${NC}/index.php/s/${token}`)
	const csp = publicPage.headers.get('content-security-policy') || ''
	check(/worker-src[^;]*'self'/.test(csp), 'the public share page allows the 3D worker', csp)
	check(!/unsafe-eval|wasm-unsafe-eval/.test(csp), 'the public share page does not allow eval', csp)
	const shared = await publicPage.text()
	check(/apps\/cadviewer3d\/js\/cadviewer3d-main\.mjs/.test(shared), 'the public share page loads the FreeCAD handler')
	const dl = Buffer.from(await (await fetch(`${NC}/index.php/s/${token}/download`)).arrayBuffer())
	check(Buffer.compare(original, dl) === 0, 'the public link delivers the file unchanged')
}

process.exit(failures ? 1 : 0)
