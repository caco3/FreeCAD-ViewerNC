// SPDX-License-Identifier: AGPL-3.0-or-later
// Browser test against a running Nextcloud with the app enabled: opens a .FCStd file from the file list
// in the Viewer, checks that the 3D view and the object tree appear, and takes screenshots.
//   NC_URL=http://localhost:8081 NC_USER=admin NC_PASS=... FILE=p.FCStd node tests/ui/smoke.mjs
import { mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const NC = process.env.NC_URL || 'http://localhost:8081'
const USER = process.env.NC_USER || 'admin'
const PASS = process.env.NC_PASS
const FILE = process.env.FILE || 'p.FCStd'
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
	defaultViewport: { width: 1280, height: 800 },
})
const page = await browser.newPage()
page.setDefaultTimeout(60_000)
page.setDefaultNavigationTimeout(120_000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
	if (m.type() === 'error' && /fcstd|wasm|script-src/i.test(m.text())) errors.push(m.text())
})

// The test VM's login form cannot be driven headless: log in with basic auth once, then use the session cookie.
async function open(path, selector) {
	for (let attempt = 1; ; attempt++) {
		await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
		if (await page.$(selector)) return
		if (attempt === 4) throw new Error('login failed')
		await page.setExtraHTTPHeaders({ Authorization: 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64') })
		await page.goto(NC + path, { waitUntil: 'domcontentloaded' })
		await page.setExtraHTTPHeaders({})
		await sleep(1000)
	}
}

await open('/index.php/apps/files/files', '.files-list, [data-cy-files-content]')
await sleep(5000)
await page.screenshot({ path: `${SHOTS}/files.png` })

// Click the file in the list, as a user does
const row = `[data-cy-files-list-row-name="${FILE}"] [data-cy-files-list-row-name-link], [data-cy-files-list-row-name="${FILE}"] .files-list__row-name-link`
await page.waitForSelector(row)
await page.click(row)
await page.waitForSelector('.fcstd canvas', { timeout: 60_000 }).catch(() => {})
check(!!(await page.$('.fcstd canvas')), 'the 3D view opens in the Viewer')
await page.waitForSelector('.fcstd .tree .row', { timeout: 60_000 }).catch(() => {})
check((await page.$$('.fcstd .tree .row')).length > 0, 'the object tree is shown')
await sleep(4000)
const note = await page.$('.fcstd .note.error')
check(!note, 'no error message')
await page.screenshot({ path: `${SHOTS}/viewer.png` })
check(errors.length === 0, 'no errors in the console' + (errors.length ? ': ' + errors.join(' | ') : ''))

await browser.close()
process.exit(failures ? 1 : 0)
