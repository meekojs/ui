// Migration to plain CSS (design/css-puro.md): contact sheets of the components for a design review, several on each
// image, with a narrow and a wide viewport in light and dark.
//
//   node scripts/migration/contact-sheet.mjs <folder> --url http://localhost:4190 [--open] [--forced] [--query "_dir=rtl"] [Component…]
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { url: { type: 'string', default: 'http://localhost:4190' }, wide: { type: 'string', default: 'light' }, open: { type: 'boolean' }, forced: { type: 'boolean' }, query: { type: 'string', default: '' } } })
const [folder, ...names] = positionals
const api = JSON.parse(await readFile(new URL('../../api.json', import.meta.url), 'utf8'))
const slug = (name) =>
	name
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()
const components = (names.length ? names : Object.keys(api.components).map((name) => name.slice(2))).filter((name) => api.components[`UI${name}`])
const views = [
	{ width: 375, height: 760, theme: 'light' },
	{ width: 375, height: 760, theme: 'dark' },
	{ width: 780, height: 760, theme: values.wide },
]
/** Opens what the demo keeps closed: a menu, a dialog, a card on hover. */
async function openDemo(page) {
	const context = page.locator('[data-demo-context]')
	if (await context.count()) return context.first().click({ button: 'right' })
	const hover = page.locator('[data-demo-hover]')
	if (await hover.count()) return hover.first().hover()
	const opener = page.locator('[data-demo-open]')
	if (await opener.count())
		await opener
			.first()
			.locator('xpath=descendant-or-self::button')
			.first()
			.click({ timeout: 5000 })
			.catch(() => {})
}
const browser = await chromium.launch({ channel: process.env.MEEKO_CHROME_PATH ? undefined : 'chrome', executablePath: process.env.MEEKO_CHROME_PATH })
const shots = new Map()
const queue = components.flatMap((name) => views.map((view) => ({ name, view })))
await Promise.all(
	Array.from({ length: 6 }, async () => {
		for (let job = queue.shift(); job; job = queue.shift()) {
			const { name, view } = job
			const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, colorScheme: view.theme, reducedMotion: 'reduce', forcedColors: values.forced ? 'active' : 'none' })
			await page.goto(`${values.url}/stage/${slug(name)}?_theme=${view.theme}&${values.query}`)
			await page.waitForSelector('[data-ready]', { timeout: 15000 }).catch(() => {})
			if (values.open) await openDemo(page)
			await page.waitForTimeout(900)
			// Only what is painted: from the top of the viewport to the bottom of the lowest element.
			const { top, bottom } = await page.evaluate(() => {
				const boxes = [...globalThis.document.querySelectorAll('[data-stage] *, dialog[open], dialog[open] *, :popover-open, :popover-open *')]
					.filter((element) => element.checkVisibility({ opacityProperty: true }))
					.map((element) => element.getBoundingClientRect())
					.filter(({ width, height }) => width && height)
				return { top: Math.max(0, Math.min(...boxes.map((box) => box.top)) - 12), bottom: Math.min(globalThis.innerHeight, Math.max(...boxes.map((box) => box.bottom)) + 16) }
			})
			const clip = { x: 0, y: top, width: view.width, height: Math.max(24, bottom - top) }
			shots.set(`${name} ${view.width} ${view.theme}`, { image: (await page.screenshot({ clip })).toString('base64'), height: clip.height })
			await page.close()
		}
	}),
)
await mkdir(resolve(folder), { recursive: true })
const row = (name) => {
	const images = views.map((view) => shots.get(`${name} ${view.width} ${view.theme}`))
	return { height: Math.max(...images.map(({ height }) => height)) + 24, html: `<h2>${name}</h2><section>${images.map(({ image }) => `<img src="data:image/png;base64,${image}">`).join('')}</section>` }
}
const sheets = [{ height: 0, html: '' }]
for (const { height, html } of components.map(row)) {
	if (sheets.at(-1).html && sheets.at(-1).height + height > 1500) sheets.push({ height: 0, html: '' })
	sheets.at(-1).height += height
	sheets.at(-1).html += html
}
for (const [index, { html }] of sheets.entries()) {
	const page = await browser.newPage({ viewport: { width: 1546, height: 200 } })
	await page.setContent(`<style>body{margin:0;font:600 12px sans-serif;background:#999}section{display:flex;gap:8px;align-items:start}h2{margin:4px;font-size:12px;line-height:16px}</style>${html}`)
	await writeFile(join(resolve(folder), `${String(index).padStart(2, '0')}.png`), await page.screenshot({ fullPage: true }))
	await page.close()
}
await browser.close()
