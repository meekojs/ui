// The playground (`bun run dev`): every component renders on its stage without errors, a control changes the component
// and the address, and the search finds components. It serves playground/ with `meeko dev`, so it needs `bun run build`.
/* global document, getComputedStyle, innerWidth, NodeFilter -- used inside the functions that run in the browser */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { after, before, test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { launchBrowser } from './helpers/browser.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const cli = fileURLToPath(new URL('cli.js', import.meta.resolve('@meekojs/meeko')))
const api = JSON.parse(await readFile(new URL('../api.json', import.meta.url), 'utf8'))
const slugOf = (demo) =>
	demo
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()
const components = Object.keys(api.components).map((name) => ({ name, demo: name.slice(2), slug: slugOf(name.slice(2)) }))
/** Tabs that walk the components at once. */
const tabs = 6

let server
let origin
let browser
let output = ''

async function freePort() {
	const probe = createServer()
	await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve))
	const { port } = probe.address()
	await new Promise((resolve) => probe.close(resolve))
	return port
}

before(
	async () => {
		const port = await freePort()
		origin = `http://localhost:${port}`
		server = spawn(process.execPath, [cli, 'dev', 'playground'], { cwd: root, env: { ...process.env, MEEKO_PORT: String(port), NODE_OPTIONS: '--max-old-space-size=8192' }, stdio: ['ignore', 'pipe', 'pipe'] })
		server.stdout.on('data', (data) => (output += data))
		server.stderr.on('data', (data) => (output += data))
		const deadline = Date.now() + 60_000
		while (
			!(await fetch(origin).then(
				(response) => response.ok,
				() => false,
			))
		) {
			assert.ok(server.exitCode === null && Date.now() < deadline, `meeko dev did not start:\n${output}`)
			await delay(250)
		}
		browser = await launchBrowser()
		// With an empty cache, Vite optimizes dependencies as it finds them and reloads the page: the first load is
		// slow, and the heaviest demo is asked for before the walk so that no reload happens during it.
		const page = await browser.newPage()
		for (const slug of ['button', 'markdown-editor']) {
			await page.goto(`${origin}/${slug}`, { waitUntil: 'networkidle', timeout: 120_000 })
			await page.frameLocator('[data-stage-frame]').locator('[data-stage][data-ready]').waitFor({ timeout: 60_000 })
		}
		await page.close()
	},
	{ timeout: 300_000 },
)

after(async () => {
	await browser?.close()
	server?.kill()
})

/** A page that records what must never happen: errors in the console, uncaught ones and hydration mismatches. */
async function openPage(options = {}) {
	const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options })
	const problems = []
	page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
	page.on('console', (message) => {
		if (message.type() === 'error' || /hydrat|hidrat/i.test(message.text())) problems.push(`${message.type()}: ${message.text()}`)
	})
	return { page, problems }
}

/** The stage of the open component page, once it is hydrated. */
async function stageOf(page) {
	const frame = page.frameLocator('[data-stage-frame]')
	await frame.locator('[data-stage][data-ready]').waitFor({ timeout: 20_000 })
	return frame
}

/** Opens what the demo keeps closed, and returns whether it had something to open. */
async function openDemo(stage) {
	const context = stage.locator('[data-demo-context]')
	if (await context.count()) {
		await context.click({ button: 'right' })
		return true
	}
	const hover = stage.locator('[data-demo-hover]')
	if (await hover.count()) {
		await hover.first().hover()
		return true
	}
	const opener = stage.locator('[data-demo-open]')
	if (!(await opener.count())) return false
	const tag = await opener.first().evaluate((element) => element.tagName)
	await (tag === 'BUTTON' ? opener.first() : opener.first().locator('button').first()).click()
	return true
}

/** Elements of the stage that are painted with a size; with `overlay`, those of the top layer and of the notices. */
const painted = (stage, overlay) =>
	stage.locator('body').evaluate((body, overlay) => {
		const visible = (element) => {
			const box = element.getBoundingClientRect()
			return box.width >= 4 && box.height >= 4 && element.checkVisibility({ opacityProperty: false, visibilityProperty: true })
		}
		// Text, a picture or a field; or a shape of its own, such as the ring of a spinner or the bar of a skeleton.
		const drawn = (element) => {
			const style = getComputedStyle(element)
			return style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.borderTopWidth !== '0px' || style.animationName !== 'none'
		}
		const shows = (element) => visible(element) && (element.textContent.trim() !== '' || element.matches('img, svg, input, textarea, progress, canvas') || element.querySelector('img, svg, input, textarea, canvas') !== null || drawn(element))
		if (!overlay) return [...body.querySelectorAll('[data-stage] *')].filter(shows).length
		// The host of the notices is a popover that is always open: what counts is what it holds.
		const layers = [...body.querySelectorAll('dialog[open], [popover]:popover-open')].flatMap((layer) => (layer.getAttribute('aria-live') ? [...layer.children] : [layer]))
		return [...layers, ...body.querySelectorAll('[data-stage] [role=alert], [data-stage] [data-ui-toast]')].filter(shows).length
	}, overlay)

async function checkComponent({ name, demo, slug }, page, problems) {
	assert.ok(existsSync(new URL(`../playground/app/demos/${demo}.meeko`, import.meta.url)), `${name} has no demo in playground/app/demos/${demo}.meeko`)
	const stages = []
	const onResponse = (response) => {
		if (new URL(response.url()).pathname === `/stage/${slug}`) stages.push(response.status())
	}
	page.on('response', onResponse)
	try {
		for (const query of ['', '?_view=grid']) {
			const response = await page.goto(`${origin}/${slug}${query}`, { waitUntil: 'load' })
			assert.equal(response.status(), 200, `/${slug} answers 200`)
			// Only the components with variants have the grid.
			if (query && !(await page.getByRole('group', { name: 'Vista' }).count())) continue
			const stage = await stageOf(page)
			assert.equal(await stage.locator('[data-stage-missing]').count(), 0, `${name}: the stage finds its demo`)
			assert.equal(await stage.getByText('La demo falló').count(), 0, `${name}: the demo does not fail`)
			if (query) {
				assert.ok((await stage.locator('[data-cell]').count()) > 1, `${name}: the grid repeats the demo`)
				continue
			}
			await delay(100)
			if (await openDemo(stage)) {
				await assert.doesNotReject(async () => {
					const deadline = Date.now() + 5000
					while (!(await painted(stage, true))) {
						assert.ok(Date.now() < deadline)
						await delay(100)
					}
				}, `${name}: opening it shows something`)
			} else assert.ok(await painted(stage, false), `${name}: the stage has visible content`)
		}
		assert.deepEqual([...new Set(stages)], [200], `${name}: the stage answers 200`)
		assert.deepEqual(problems, [], `${name}: no errors in the console`)
	} finally {
		page.off('response', onResponse)
	}
}

test('every component of api.json has a demo that renders without errors', { timeout: 600_000 }, async () => {
	const queue = [...components]
	const failures = []
	await Promise.all(
		Array.from({ length: tabs }, async () => {
			let tab = await openPage()
			for (let component = queue.shift(); component; component = queue.shift()) {
				try {
					await checkComponent(component, tab.page, tab.problems)
				} catch (error) {
					failures.push(`${component.name}: ${error.message.split('\n').slice(0, 12).join('\n')}`)
					// A broken page must not spread its errors to the next component.
					await tab.page.close()
					tab = await openPage()
				}
			}
			await tab.page.close()
		}),
	)
	assert.deepEqual(failures, [], failures.join('\n\n'))
})

test('the demo of UIToast stacks up to the limit, and never two toasts in the same place', { timeout: 120_000 }, async () => {
	const { page, problems } = await openPage()
	await page.goto(`${origin}/toast`, { waitUntil: 'networkidle' })
	const stage = await stageOf(page)
	const alone = stage.locator('[popover]:not([aria-live])')
	assert.equal(await alone.count(), 1)
	for (let click = 0; click < 8; click++) await stage.getByRole('button', { name: 'Mostrar aviso' }).click()
	assert.equal(await stage.locator('[popover][aria-live] > div').count(), 5)
	assert.equal(await alone.count(), 0)
	assert.deepEqual(problems, [])
	await page.close()
})

test('a control changes the component and the address, and reloading keeps it', { timeout: 120_000 }, async () => {
	const { page, problems } = await openPage()
	await page.goto(`${origin}/button`, { waitUntil: 'networkidle' })
	let button = (await stageOf(page)).getByRole('button', { name: 'Guardar cambios' })
	const background = () => button.evaluate((element) => getComputedStyle(element).backgroundColor)
	const solid = await background()

	await page.locator('[data-control=variant]').getByRole('combobox').click()
	await page.getByRole('option', { name: 'outline', exact: true }).click()
	await page.locator('[data-control=disabled]').getByRole('switch').click()
	await page.waitForURL(/variant=outline/)
	await page.waitForURL(/disabled=1/)
	await delay(400)
	assert.ok(await button.isDisabled(), 'the switch disables the component')
	assert.notEqual(await background(), solid, 'the variant repaints the component')
	const code = page.locator('[data-code] pre')
	assert.match(await code.textContent(), /<UIButton\s+disabled\s+variant="outline"\s*>|<UIButton\s+variant="outline"\s+disabled\s*>/)

	await page.reload({ waitUntil: 'networkidle' })
	button = (await stageOf(page)).getByRole('button', { name: 'Guardar cambios' })
	assert.ok(await button.isDisabled(), 'the address keeps the combination')
	assert.ok(await page.locator('[data-control=disabled]').getByRole('switch').isChecked())
	assert.match(await page.locator('[data-control=variant]').getByRole('combobox').textContent(), /outline/)

	await page.getByRole('button', { name: 'Restablecer' }).click()
	await page.waitForURL((url) => url.search === '')
	button = (await stageOf(page)).getByRole('button', { name: 'Guardar cambios' })
	await button.click()
	await page.locator('[data-events]').getByText('click', { exact: true }).waitFor()
	assert.deepEqual(problems, [])
	await page.close()
})

test('an untouched control shows what the component does without it', { timeout: 60_000 }, async () => {
	const { page, problems } = await openPage()
	const control = (name) => page.locator(`[data-control="${name}"]`)
	await page.goto(`${origin}/button`, { waitUntil: 'networkidle' })
	await stageOf(page)
	assert.match(await control('variant').getByRole('combobox').textContent(), /Por defecto \(solid\)/)

	await page.goto(`${origin}/modal`, { waitUntil: 'networkidle' })
	await stageOf(page)
	for (const name of ['closeOnEscape', 'closeOnBackdrop', 'closeButton']) assert.ok(await control(name).getByRole('switch').isChecked(), `${name} is true by default`)
	assert.ok(!(await control('lazy').getByRole('switch').isChecked()))

	await page.goto(`${origin}/chart`, { waitUntil: 'networkidle' })
	await stageOf(page)
	assert.match(await control('legend').getByRole('combobox').textContent(), /Automático/, 'a switch cannot show what the chart decides by itself')
	assert.deepEqual(problems, [])
	await page.close()
})

test('the toolbar forces the theme, the width and the direction of the stage', { timeout: 60_000 }, async () => {
	const { page, problems } = await openPage({ colorScheme: 'light' })
	await page.goto(`${origin}/button?_theme=dark&_width=mobile&_dir=rtl`, { waitUntil: 'networkidle' })
	const stage = await stageOf(page)
	const read = () => stage.locator('html').evaluate((html) => ({ theme: html.dataset.theme, direction: html.dir, width: innerWidth }))
	await stage.locator('html[data-theme=dark]').waitFor()
	assert.deepEqual(await read(), { theme: 'dark', direction: 'rtl', width: 390 })

	await page.getByRole('group', { name: 'Tema del escenario' }).getByText('Auto').click()
	await stage.locator('html[data-theme=light]').waitFor()
	assert.deepEqual(problems, [])
	await page.close()
})

test('the search filters the components, opens the first one and says when there is none', { timeout: 60_000 }, async () => {
	const { page, problems } = await openPage()
	await page.goto(origin, { waitUntil: 'networkidle' })
	const groups = page.locator('[data-group]')
	const search = page.getByRole('searchbox', { name: 'Buscar en todos los componentes' })
	await search.fill('otp')
	await groups.getByRole('link', { name: 'InputOTP' }).waitFor()
	assert.equal(await groups.getByRole('link').count(), 1)
	await search.fill('zzz')
	await page.getByText('Ningún componente coincide con «zzz».').waitFor()

	await page.getByRole('button', { name: 'Borrar la búsqueda' }).click()
	await page.locator('body').press('/')
	const side = page.getByRole('searchbox', { name: 'Buscar componente' })
	await side.pressSequentially('date pick')
	await side.press('Enter')
	await page.waitForURL(`${origin}/date-picker`)
	await page.getByRole('heading', { level: 1, name: 'UIDatePicker' }).waitFor()
	assert.deepEqual(problems, [])
	await page.close()
})

/** Pixels that the page scrolls sideways on the smallest phone, whose width is the one of a page at 400 % of zoom. */
async function overflowOf(page, slug, longText) {
	await page.goto(`${origin}/stage/${slug}`, { waitUntil: 'load' })
	await page.locator('[data-stage][data-ready]').waitFor({ timeout: 20_000 })
	return page.evaluate((text) => {
		if (text) {
			const walker = document.createTreeWalker(document.querySelector('[data-stage]'), NodeFilter.SHOW_TEXT)
			const nodes = []
			while (walker.nextNode()) if (walker.currentNode.data.trim().length > 2 && walker.currentNode.parentElement.closest('.ui-component')) nodes.push(walker.currentNode)
			for (const node of nodes) node.data = text
		}
		return document.documentElement.scrollWidth - document.documentElement.clientWidth
	}, longText)
}

test('no component widens the page on a phone of 320 px, nor do its long texts', { timeout: 180_000 }, async () => {
	const long = 'Continuar con la configuración avanzada ahora'
	const word = 'correo.electronico.larguisimo@subdominio.ejemplo.org'
	const cases = [...components.map(({ slug }) => [slug]), ...['button', 'button-group', 'toggle-group', 'link', 'copy-button', 'card', 'layout-default', 'footer'].map((slug) => [slug, long]), ...['checkbox', 'radio-group', 'card', 'field', 'alert'].map((slug) => [slug, word])]
	const wide = []
	await Promise.all(
		Array.from({ length: tabs }, async () => {
			const page = await browser.newPage({ viewport: { width: 320, height: 800 } })
			for (let next; (next = cases.shift());) {
				const overflow = await overflowOf(page, ...next)
				if (overflow > 0) wide.push(`${next.join(' with ')}: ${overflow} px`)
			}
			await page.close()
		}),
	)
	assert.deepEqual(wide, [])
})
