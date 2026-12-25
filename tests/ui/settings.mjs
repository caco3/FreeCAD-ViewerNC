// SPDX-License-Identifier: AGPL-3.0-or-later
// Browser test of the administration page, against the integration Nextcloud after smoke.mjs (tests/integration/run.sh):
// a file type that is switched off no longer opens, and switching the cache off empties it. Puts everything back.
//   NC_URL=... NC_ADMIN_PASS=... NC_USER=alice NC_PASS=... node tests/ui/settings.mjs
import { mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const NC = process.env.NC_URL || 'http://localhost:8091'
const ADMIN = [process.env.NC_ADMIN || 'admin', process.env.NC_ADMIN_PASS]
const USER = [process.env.NC_USER || 'alice', process.env.NC_PASS]
const DIR = process.env.DIR || '/FreeCAD'
const SHOTS = process.env.SHOTS || 'build/shots'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failures = 0
const check = (ok, what) => {
	console.log((ok ? 'ok   ' : 'FAIL ') + what)
	if (!ok) failures++
}

mkdirSync(SHOTS, { recursive: true })
const browser = await puppeteer.launch({
	executablePath: process.env.CHROME || '/usr/bin/google-chrome',
	headless: true,
	args: ['--no-first-run', '--lang=en-GB', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
	defaultViewport: { width: 1280, height: 900 },
})

async function session([user, password]) {
	const page = await (await browser.createBrowserContext()).newPage()
	page.setDefaultTimeout(60_000)
	page.setDefaultNavigationTimeout(120_000)
	page.open = async (path, selector) => {
		for (let attempt = 1; ; attempt++) {
			await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
			if (await page.waitForSelector(selector, { timeout: 10_000 }).catch(() => null)) return
			if (attempt === 4) throw new Error('login failed: ' + path)
			await page.setExtraHTTPHeaders({ Authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64') })
			await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
			await page.setExtraHTTPHeaders({})
			await sleep(1000)
		}
	}
	return page
}

const admin = await session(ADMIN)
const form = '.declarative-settings-section'
const openSettings = async () => {
	await admin.open('/index.php/settings/admin/cadviewer3d', `${form} input[type=checkbox]`)
	await sleep(1000)
}
const boxes = () => admin.$$eval(`${form} input[type=checkbox]`, (els) => els.map((e) => e.checked))

/** Clicks the box with this label, and confirms with the password if Nextcloud asks for it */
async function toggle(label) {
	const saved = admin.waitForResponse((r) => r.url().includes('/settings/api/declarative/value'), { timeout: 30_000 })
	await admin.evaluate((form, label) => {
		[...document.querySelectorAll(`${form} label, ${form} .checkbox-radio-switch__text`)].find((e) => e.textContent.trim() === label).click()
	}, form, label)
	const dialog = await admin.waitForSelector('input[type=password]', { visible: true, timeout: 3000 }).catch(() => null)
	if (dialog) {
		await dialog.type(ADMIN[1])
		await dialog.press('Enter')
	}
	check((await saved).ok(), `"${label}" is saved`)
	await sleep(1000)
}

await openSettings()
check((await boxes()).join() === 'true,true,true,true,true', 'the settings page has its five boxes, all ticked: ' + (await boxes()).join())
await admin.screenshot({ path: `${SHOTS}/settings.png` })

const user = await session(USER)
const files = () => user.open('/index.php/apps/files/files?dir=' + encodeURIComponent(DIR), '.files-list, [data-cy-files-content]')
/** Whether a click on the file opens the 3D viewer */
async function opens(name) {
	await files()
	const row = `[data-cy-files-list-row-name="${name}"]`
	await user.waitForSelector(row)
	await sleep(2000)
	await user.click(`${row} [data-cy-files-list-row-name-link], ${row} .files-list__row-name-link`)
	return !!await user.waitForSelector('.fcstd-ui canvas', { timeout: 10_000 }).catch(() => null)
}
const databases = () => user.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))

check(await opens('assembly.step'), 'a STEP file opens')
await user.waitForSelector('.cadviewer3d-save:not([disabled])')
await sleep(2000)
check((await databases()).includes('fcstd-js'), 'the converted model is kept in the browser')
const files_ = () => user.evaluate(() => window.caches.keys())
check((await files_()).includes('cadviewer3d-files'), 'the file is kept in the browser')
const statuses = []
const status = (r) => {
	if (r.url().endsWith('/assembly.step') && r.request().method() === 'GET') statuses.push(r.status())
}
user.on('response', status)
check(await opens('assembly.step'), 'it opens again')
await user.waitForSelector('.cadviewer3d-save:not([disabled])')
check(statuses.join() === '304', 'an unchanged file is not downloaded again: ' + statuses.join())
user.off('response', status)

await toggle('STL files (.stl)')
await toggle('Keep cached models in the browser')
await openSettings()
check((await boxes()).join() === 'true,true,false,true,false', 'the boxes stay as they were set: ' + (await boxes()).join())

check(!await opens('plate.stl'), 'a switched off file type no longer opens in the 3D viewer')
const kernel = []
const listen = (r) => {
	if (/occt/i.test(r.url())) kernel.push(r.url())
}
user.on('request', listen)
check(await opens('assembly.step'), 'the other types still do')
await user.waitForSelector('.cadviewer3d-save:not([disabled])')
check(kernel.length > 0, 'without the cache the file is converted again')
user.off('request', listen)
await files()
await sleep(2000)
check(!(await databases()).includes('fcstd-js'), 'with the cache switched off, what was kept is deleted')
check(!(await files_()).includes('cadviewer3d-files'), 'and so are the kept files')

await toggle('STL files (.stl)')
await toggle('Keep cached models in the browser')
check(await opens('plate.stl'), 'switched on again, the STL file opens again')

await user.waitForSelector('.cadviewer3d-save:not([disabled])')
await sleep(2000)
const kept = async () => [...await databases(), ...await user.evaluate(() => window.caches.keys())]
	.filter((name) => name === 'fcstd-js' || name === 'cadviewer3d-files').length
check(await kept() === 2, 'the file and the model are kept again')
await user.goto(NC + '/index.php/logout?requesttoken=' + encodeURIComponent(await user.evaluate(() => window.OC.requestToken)), { waitUntil: 'networkidle2' })
await user.waitForSelector('input[type=password]')
await sleep(2000)
check(await kept() === 0, 'the login page after logging out deletes them')

await browser.close()
process.exit(failures ? 1 : 0)
