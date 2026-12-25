// SPDX-License-Identifier: AGPL-3.0-or-later
// Browser test against a running Nextcloud with the app enabled and tests/fixtures/demo.FCStd in the user's files
// (tools/make-demo-fcstd.py): the file is opened from the file list in the Viewer, the 3D view and the object tree
// are checked (with linked.FCStd there too: a link into another file), and screenshots are taken.
//   NC_URL=http://localhost:8081 NC_USER=admin NC_PASS=... DIR=/FreeCAD FILE=demo.FCStd node tests/ui/smoke.mjs
// BROWSER=firefox (with FIREFOX=/path, default /usr/bin/firefox) runs it in Firefox, without the touch checks.
// HEADFUL=1 opens a window: headless Firefox has no WebGL without a graphics card (CI uses xvfb-run).
import { mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const NC = process.env.NC_URL || 'http://localhost:8081'
const USER = process.env.NC_USER || 'admin'
const PASS = process.env.NC_PASS
const FILE = process.env.FILE || 'demo.FCStd'
// The folder with the file: the file list only renders the rows in view.
const DIR = process.env.DIR || '/'
const SHOTS = process.env.SHOTS || 'build/shots'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failures = 0
const check = (ok, what) => {
	console.log((ok ? 'ok   ' : 'FAIL ') + what)
	if (!ok) failures++
}

mkdirSync(SHOTS, { recursive: true })
const FIREFOX = process.env.BROWSER === 'firefox'
const browser = await puppeteer.launch(FIREFOX
	? {
			browser: 'firefox',
			executablePath: process.env.FIREFOX || '/usr/bin/firefox',
			headless: !process.env.HEADFUL,
			// WebGL in software where there is no GPU
			extraPrefsFirefox: { 'webgl.force-enabled': true, 'intl.accept_languages': 'en-GB' },
			defaultViewport: { width: 1280, height: 800 },
		}
	: {
			executablePath: process.env.CHROME || '/usr/bin/google-chrome',
			headless: true,
			// Software WebGL by default (CI has no GPU); CHROME_ARGS (JSON array) replaces these flags, e.g. '["--ignore-gpu-blocklist"]' to use the real GPU
			args: ['--no-first-run', '--lang=en-GB', ...(process.env.CHROME_ARGS ? JSON.parse(process.env.CHROME_ARGS) : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])],
			defaultViewport: { width: 1280, height: 800 },
		})
const page = await browser.newPage()
page.setDefaultTimeout(60_000)
page.setDefaultNavigationTimeout(120_000)
const errors = []
// Uncaught errors of this app (other apps of the test system have their own: e.g. the recommendations app gets a 401)
page.on('pageerror', (e) => {
	if (/fcstd|wasm|eval/i.test(e.message) || /cadviewer3d/.test(e.stack || '')) errors.push(e.message)
})
// Console errors of this app and CSP violations (the test VM has unrelated noise from other apps).
page.on('console', (m) => {
	const text = m.text()
	if (process.env.VERBOSE && !/recommendations|violates/.test(text)) console.log('console', m.type(), text.slice(0, 250))
	if (m.type() === 'error' && (/fcstd|wasm|script-src|unsafe-eval/i.test(text) || /cadviewer3d/.test(m.location()?.url || ''))) errors.push(text)
})

// The test VM's login form cannot be driven headless: log in with basic auth once, then use the session cookie.
async function open(path, selector, page) {
	for (let attempt = 1; ; attempt++) {
		await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
		// waited for, not looked up once: Nextcloud may still redirect while the page loads
		if (await page.waitForSelector(selector, { timeout: 10_000 }).catch(() => null)) return
		if (attempt === 4) throw new Error('login failed')
		await page.setExtraHTTPHeaders({ Authorization: 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64') })
		await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
		await page.setExtraHTTPHeaders({})
		await sleep(1000)
	}
}

await open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]', page)

/** Clicks "Save image" in a page and returns what would have been downloaded: name, size and number of colours. */
async function savedImage(target) {
	await target.evaluate(() => {
		window.__saved = null
		const create = URL.createObjectURL.bind(URL)
		URL.createObjectURL = (blob) => {
			window.__blob = blob
			return create(blob)
		}
		HTMLAnchorElement.prototype.click = function() {
			window.__saved = this.download
		}
	})
	await target.click('.cadviewer3d-save')
	await target.waitForFunction(() => window.__saved)
	return target.evaluate(async () => {
		const bitmap = await createImageBitmap(window.__blob)
		const canvas = document.createElement('canvas')
		canvas.width = bitmap.width
		canvas.height = bitmap.height
		const context = canvas.getContext('2d')
		context.drawImage(bitmap, 0, 0)
		const pixels = new Uint32Array(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
		let hash = 0
		for (const pixel of pixels) hash = (Math.imul(hash, 31) + pixel) | 0
		return { name: window.__saved, type: window.__blob.type, width: bitmap.width, colours: new Set(pixels).size, hash }
	})
}

// The file list shows the picture stored in the file
const rowSelector = `[data-cy-files-list-row-name="${FILE}"]`
await page.waitForSelector(rowSelector)
await sleep(3000)
check(await page.$eval(rowSelector, (row) => !!row.querySelector('img[src*="preview"]')), 'the file list shows the thumbnail from the file')
await page.screenshot({ path: `${SHOTS}/files.png` })

// Click the file, as a user does
await page.click(`${rowSelector} [data-cy-files-list-row-name-link], ${rowSelector} .files-list__row-name-link`)
await page.waitForSelector('.fcstd-ui canvas', { timeout: 60_000 }).catch(() => {})
check(!!(await page.$('.fcstd-ui canvas')), 'the 3D view opens in the Viewer')
await page.waitForSelector('.fcstd-tree .fcstd-row', { timeout: 60_000 }).catch(() => {})
const labels = await page.$$eval('.fcstd-tree .fcstd-label', (els) => els.map((e) => e.textContent))
check(['Demo assembly', 'Plate', 'Pin', 'Hidden cube'].every((l) => labels.includes(l)), 'the object tree follows the FreeCAD groups: ' + labels.join(', '))

const state = () => page.$$eval('.fcstd-tree .fcstd-row', (rows) => Object.fromEntries(rows.map((r) => [r.querySelector('.fcstd-label').textContent, r.querySelector('input').checked])))
const before = await state()
check(before.Plate && before.Pin && !before['Hidden cube'], 'default visibility comes from the file')
await sleep(3000)
check(await page.evaluate(() => {
	// the widget is painted in the colours of the Nextcloud theme
	const probe = document.createElement('div')
	probe.style.backgroundColor = 'var(--color-main-background)'
	document.body.append(probe)
	const theme = getComputedStyle(probe).backgroundColor
	probe.remove()
	return getComputedStyle(document.querySelector('.fcstd-ui')).backgroundColor === theme
}), 'the widget uses the theme colours of Nextcloud')
check(!(await page.$('.fcstd-note.error')), 'no error message')
await page.screenshot({ path: `${SHOTS}/viewer.png` })

const picture = await savedImage(page)
check(picture.name === FILE.replace(/\.fcstd$/i, '.png') && picture.type === 'image/png' && picture.colours > 10,
	`the view can be saved as a picture: ${picture.name}, ${picture.width} px wide, ${picture.colours} colours`)

// The tree starts folded: the document and its top objects are listed; opening one shows the rest
const shown = () => page.$$eval('.fcstd-tree .fcstd-row', (rows) => rows.filter((r) => r.offsetParent).map((r) => r.querySelector('.fcstd-label').textContent))
check((await shown()).join() === 'Document,Demo assembly', 'the tree is folded at the start: ' + (await shown()).join())
for (const row of await page.$$('.fcstd-tree .fcstd-row')) {
	if ((await row.$eval('.fcstd-label', (e) => e.textContent)) === 'Demo assembly') await (await row.$('.fcstd-fold')).click()
}
check((await shown()).includes('Hidden cube'), 'opening the assembly shows its children')

// Switch the hidden cube on: its shape is converted on demand
for (const row of await page.$$('.fcstd-tree .fcstd-row')) {
	if ((await row.$eval('.fcstd-label', (e) => e.textContent)) === 'Hidden cube') await (await row.$('input')).click()
}
await sleep(3000)
check((await state())['Hidden cube'] === true, 'a hidden object can be switched on')
check(!(await page.$('.fcstd-note.error')), 'still no error message')
// A document that links into another file: the other file is downloaded from next to it
await open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]', page)
const linkedRow = '[data-cy-files-list-row-name="linked.FCStd"]'
if (await page.waitForSelector(linkedRow, { timeout: 10_000 }).catch(() => null)) {
	const downloads = []
	page.on('request', (r) => downloads.push(new URL(r.url()).pathname))
	await page.click(`${linkedRow} [data-cy-files-list-row-name-link], ${linkedRow} .files-list__row-name-link`)
	await page.waitForFunction(() => [...document.querySelectorAll('.fcstd-tree .fcstd-label')].some((e) => e.textContent === 'Linked pin'), { timeout: 60_000 }).catch(() => {})
	await sleep(3000)
	check(downloads.some((p) => p.endsWith('/FreeCAD/demo.FCStd')), 'the linked document is downloaded: ' + downloads.filter((p) => /fcstd$/i.test(p)).join(', '))
	check(!(await page.$('.fcstd-note.error')), 'the linked shape is shown without error')
	await page.screenshot({ path: `${SHOTS}/linked.png` })
}

// STEP, STL and 3MF files open in the same viewer
for (const [name, expected] of [['assembly.step', ['Stool', 'Seat', 'Leg']], ['plate.stl', ['plate']], ['blocks.3mf', ['blocks', 'Base', 'Tower']]]) {
	await open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]', page)
	const row = `[data-cy-files-list-row-name="${name}"]`
	if (!await page.waitForSelector(row, { timeout: 10_000 }).catch(() => null)) continue
	await page.click(`${row} [data-cy-files-list-row-name-link], ${row} .files-list__row-name-link`)
	await page.waitForSelector('.cadviewer3d-save:not([disabled])', { timeout: 60_000 }).catch(() => {})
	await sleep(2000)
	const found = await page.$$eval('.fcstd-tree .fcstd-label', (els) => els.map((e) => e.textContent))
	check(expected.every((l) => found.includes(l)) && !(await page.$('.fcstd-note.error')), `${name} is shown: ${found.join(', ')}`)
	const shown = await savedImage(page)
	check(shown.colours > 1, `${name} draws something: ${shown.colours} colours`)
	await page.screenshot({ path: `${SHOTS}/${name.split('.')[1]}.png` })
}

// What was converted once is kept in the browser: the next visit shows it without starting the 3D kernel
if (FILE === 'demo.FCStd') {
	await open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]', page)
	const row = '[data-cy-files-list-row-name="assembly.step"]'
	if (await page.waitForSelector(row, { timeout: 10_000 }).catch(() => null)) {
		const kernel = []
		const listen = (r) => {
			if (/occt/i.test(r.url())) kernel.push(r.url())
		}
		page.on('request', listen)
		await page.click(`${row} [data-cy-files-list-row-name-link], ${row} .files-list__row-name-link`)
		await page.waitForSelector('.cadviewer3d-save:not([disabled])', { timeout: 60_000 }).catch(() => {})
		await sleep(2000)
		const found = await page.$$eval('.fcstd-tree .fcstd-label', (els) => els.map((e) => e.textContent))
		check(found.includes('Stool') && kernel.length === 0, 'opened again, the STEP file comes from the browser cache' + (kernel.length ? ': loaded ' + kernel.join(', ') : ''))
		page.off('request', listen)
	}
}

// A public link to the folder: the linked document is read from inside the share, without a login
if (FILE === 'demo.FCStd') {
	const share = await fetch(`${NC}/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json`, {
		method: 'POST',
		headers: { Authorization: 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64'), 'OCS-APIRequest': 'true' },
		body: new URLSearchParams({ path: DIR, shareType: '3', permissions: '1' }),
	})
	const token = (await share.json()).ocs?.data?.token
	const guest = await (await browser.createBrowserContext()).newPage()
	const requests = []
	guest.on('request', (r) => requests.push(new URL(r.url()).pathname))
	await guest.goto(`${NC}/index.php/s/${token}`, { waitUntil: 'domcontentloaded' })
	const row = '[data-cy-files-list-row-name="linked.FCStd"]'
	await guest.waitForSelector(row, { timeout: 60_000 })
	await guest.click(`${row} [data-cy-files-list-row-name-link], ${row} .files-list__row-name-link`)
	await guest.waitForFunction(() => [...document.querySelectorAll('.fcstd-tree .fcstd-label')].some((e) => e.textContent === 'Linked pin'), { timeout: 60_000 }).catch(() => {})
	await sleep(3000)
	check(requests.some((p) => p.includes('/public.php/') && p.endsWith('/demo.FCStd')), 'on a public folder link the linked document is downloaded from the share')
	const note = await guest.$('.fcstd-note.error')
	await guest.screenshot({ path: `${SHOTS}/public.png` })
	check(!note, 'on a public folder link the linked shape is shown without error' + (note ? ': ' + await note.evaluate((e) => e.textContent) : ''))
}

// A public link to a single file: the 3D view works there without a login
if (FILE === 'demo.FCStd') {
	const share = await fetch(`${NC}/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json`, {
		method: 'POST',
		headers: { Authorization: 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64'), 'OCS-APIRequest': 'true' },
		body: new URLSearchParams({ path: `${DIR.replace(/\/$/, '')}/${FILE}`, shareType: '3', permissions: '1' }),
	})
	const token = (await share.json()).ocs?.data?.token
	const guest = await (await browser.createBrowserContext()).newPage()
	await guest.goto(`${NC}/index.php/s/${token}`, { waitUntil: 'domcontentloaded' })
	// The viewer opens by itself; if the page shows the file list instead, click the file
	const row = `[data-cy-files-list-row-name="${FILE}"]`
	await guest.waitForSelector(`.fcstd-ui canvas, ${row}`, { timeout: 60_000 }).catch(() => {})
	if (!(await guest.$('.fcstd-ui canvas'))) await guest.click(`${row} [data-cy-files-list-row-name-link], ${row} .files-list__row-name-link`).catch(() => {})
	await guest.waitForFunction(() => [...document.querySelectorAll('.fcstd-tree .fcstd-label')].some((e) => e.textContent === 'Demo assembly'), { timeout: 60_000 }).catch(() => {})
	await sleep(3000)
	const labels = await guest.$$eval('.fcstd-tree .fcstd-label', (els) => els.map((e) => e.textContent))
	const note = await guest.$('.fcstd-note.error')
	await guest.screenshot({ path: `${SHOTS}/public-file.png` })
	check(labels.includes('Demo assembly'), 'on a public file link the 3D view opens: ' + labels.join(', '))
	check(!note, 'on a public file link the shapes are shown without error' + (note ? ': ' + await note.evaluate((e) => e.textContent) : ''))
}

// On a phone: one finger turns the view, two fingers zoom
if (!FIREFOX) {
	const phone = await browser.createBrowserContext().then((c) => c.newPage())
	phone.setDefaultTimeout(60_000)
	phone.setDefaultNavigationTimeout(120_000)
	await phone.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
	await open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]', phone)
	// On a busy runner the list of a new session now and then stays without its rows: then it is loaded again
	for (let attempt = 1; !(await phone.waitForSelector(rowSelector, { timeout: 30_000 }).catch(() => null)); attempt++) {
		await phone.screenshot({ path: `${SHOTS}/phone-no-row-${attempt}.png` })
		if (attempt === 3) throw new Error(`the file list on the phone does not show ${FILE}`)
		console.log('     the file list on the phone has no rows yet: loading it again')
		await phone.reload({ waitUntil: 'domcontentloaded' })
	}
	await sleep(3000)
	await phone.click(`${rowSelector} [data-cy-files-list-row-name-link], ${rowSelector} .files-list__row-name-link`)
	await phone.waitForSelector('.cadviewer3d-save:not([disabled])')
	await sleep(3000)
	const before = await savedImage(phone)
	const finger = await phone.touchscreen.touchStart(150, 420)
	for (let i = 1; i <= 10; i++) await finger.move(150 + i * 10, 420 + i * 5)
	await finger.end()
	await sleep(1500)
	const turned = await savedImage(phone)
	check(turned.hash !== before.hash, 'touch: one finger turns the view')
	const left = await phone.touchscreen.touchStart(150, 420)
	const right = await phone.touchscreen.touchStart(240, 420)
	for (let i = 1; i <= 10; i++) {
		await left.move(150 - i * 8, 420)
		await right.move(240 + i * 8, 420)
	}
	await left.end()
	await right.end()
	await sleep(1500)
	const zoomed = await savedImage(phone)
	check(zoomed.hash !== turned.hash, 'touch: two fingers zoom')
	await phone.screenshot({ path: `${SHOTS}/phone.png` })
}

check(errors.length === 0, 'no errors in the console' + (errors.length ? ': ' + errors.join(' | ') : ''))

await browser.close()
process.exit(failures ? 1 : 0)
