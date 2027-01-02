// The app of `playground/` in a real browser: `bun run test:e2e`, which builds it first. `MEEKO_BROWSER=webkit` or
// `firefox` changes the engine.
/* global CSS, document, getComputedStyle, localStorage, location, MutationObserver, requestAnimationFrame, window, XPathResult */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { after, before, describe, test } from 'node:test'
import { chromium, firefox, webkit } from 'playwright-core'

const engine = process.env.MEEKO_BROWSER || 'chromium'
const PAGES_AT_ONCE = 8

/**
 * What a browser says that is not of the package: the empty icon that Meeko writes in each page, which its own policy
 * blocks (https://github.com/meekojs/meeko/issues/983), a key of the viewport that Safari does not know, a header that is
 * repeated for old browsers, and that Firefox was asked for a size while the page was still arriving.
 */
const KNOWN = /FaviconLoader|'data:,'|"interactive-widget" not recognized|Ignoring ‘x-frame-options’|Layout was forced before the page was fully loaded/

/** With the machine busy, WebKit says it of the code of a page that uses it a little later. Chromium still looks for what is asked for and not used. */
const LATE = /was preloaded using link preload but not used within a few seconds/

const isKnown = (text) => KNOWN.test(text) || (engine === 'webkit' && LATE.test(text))

/** Each page, with an example of those that have a parameter. */
const examples = { '/demo/dashboard/clients/[id]': '1', '/demo/dashboard/orders/[id]': '1036', '/demo/dashboard/products/[id]': 'chair' }
const routes = globSync('**/*.meeko', { cwd: 'playground/app/pages' })
	.map((file) => `/${file.replaceAll('\\', '/').replace(/\.meeko$/, '')}`)
	.filter((route) => !/\/\+(?:error|layout)$/.test(route))
	.map((route) => route.replace(/\/index$/, '') || '/')
	.map((route) => (examples[route] ? route.replace('[id]', examples[route]) : route))

/** Those of the sheets, without their prefix: in the page, each one has to have it. */
const bareClasses = globSync('src/app/styles/{components,utilities}/*.css')
	.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/\.ui-([\w-]+)/g)].map(([, name]) => name))
	.filter((name, place, all) => all.indexOf(name) === place)

let server, browser, origin

const freePort = () =>
	new Promise((done) => {
		const listener = createServer().listen(0, () => {
			const { port } = listener.address()
			listener.close(() => done(port))
		})
	})

const launch = () => {
	const executablePath = process.env.MEEKO_CHROME_PATH
	return engine === 'chromium' ? chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' }) : { firefox, webkit }[engine].launch()
}

before(async () => {
	const port = await freePort()
	origin = `http://localhost:${port}`
	server = spawn('bun', ['.meeko/output/bun/index.js'], { cwd: 'playground', env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] })
	await new Promise((ready, fail) => {
		server.stdout.once('data', ready)
		server.once('exit', () => fail(new Error('The playground did not start: build it first')))
	})
	browser = await launch()
})

after(async () => {
	await browser?.close()
	server?.kill()
})

/** What a page was waiting for when its time ran out. One that does not even answer is stuck, and says that. */
async function whyNotLoaded(page, pending) {
	const state = page.evaluate(() => `${document.readyState}, ${'meekoHydrated' in document.documentElement.dataset ? 'hydrated' : 'not hydrated'}`)
	const answer = await Promise.race([state.catch((error) => error.message), new Promise((done) => setTimeout(done, 2000, 'it does not answer'))])
	const requests = [...pending].map((request) => `${request.resourceType()} ${request.url()}`)
	return `${answer}; requests without an end: ${requests.join(', ') || 'none'}`
}

/** A page that keeps what goes wrong in it. */
async function open(context, route) {
	const page = await context.newPage()
	const problems = []
	page.on('pageerror', (error) => problems.push(String(error)))
	page.on('console', (message) => ['error', 'warning'].includes(message.type()) && !isKnown(message.text()) && problems.push(message.text()))
	const pending = new Set()
	page.on('request', (request) => pending.add(request))
	for (const end of ['requestfinished', 'requestfailed']) page.on(end, (request) => pending.delete(request))
	page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`))
	// With the machine busy, WebKit sometimes leaves a page without even asking for it, and the server answers meanwhile:
	// only then it is asked again. A page that arrived and does not finish is still a failure.
	const load = async () => {
		await page.goto(origin + route, { timeout: 15_000 }).catch((error) => {
			if (page.url() !== 'about:blank') throw error
			return page.goto(origin + route)
		})
		// A key that is pressed before the page has its JavaScript is lost.
		await page.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached' })
	}
	await load().catch(async (error) => {
		throw new Error(`${route} did not load: ${await whyNotLoaded(page, pending)}`, { cause: error })
	})
	return { page, problems }
}

/**
 * Firefox sometimes loses an Escape in the CI, and a dialog that never got it looks like one that does not close. It is
 * pressed again only if the page did not receive it: with a key that did arrive, a dialog that stays is a failure.
 */
async function pressEscape(page) {
	await page.evaluate(() => {
		window.escapeArrived = false
		window.addEventListener('keydown', (event) => event.key === 'Escape' && (window.escapeArrived = true), { capture: true, once: true })
	})
	await page.keyboard.press('Escape')
	const arrived = await page.waitForFunction(() => window.escapeArrived, null, { timeout: 2000 }).catch(() => null)
	if (arrived) return
	console.warn(`${engine} lost an Escape; the page had the focus: ${await page.evaluate(() => document.hasFocus())}`)
	await page.keyboard.press('Escape')
}

/** Also when two go out at once: the one that waited for the code, and the one that came after it. */
const noDialogs = (page) => page.waitForFunction(() => !document.querySelector('dialog[open]'))

for (const [device, viewport] of Object.entries({ desktop: { height: 900, width: 1440 }, phone: { height: 800, width: 390 } })) {
	test(`every page loads on a ${device} without an error, without going out of the screen, with its classes and no loose code`, { timeout: 180_000 }, async () => {
		// Its own browser: Firefox stops for seconds to clean up after so many pages, and the next tests would wait for it.
		await using ownBrowser = await launch()
		const context = await ownBrowser.newContext({ reducedMotion: 'reduce', viewport })
		const found = []
		const queue = [...routes]
		await Promise.all(
			Array.from({ length: PAGES_AT_ONCE }, async () => {
				for (let route = queue.shift(); route; route = queue.shift()) {
					const { page, problems } = await open(context, route)
					await page.waitForTimeout(150)
					const [overflow, bare, loose] = await page.evaluate((names) => {
						const known = new Set(names)
						const { clientWidth, scrollWidth } = document.documentElement
						const classes = new Set([...document.querySelectorAll('[class]')].flatMap((element) => [...element.classList]))
						// What is left of a tag that was cut badly is text for the compiler, so only the page shows it.
						const texts = document.evaluate('//body//text()[not(ancestor::pre or ancestor::code or ancestor::script or ancestor::style or ancestor::textarea)]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE)
						const written = Array.from({ length: texts.snapshotLength }, (_, place) => texts.snapshotItem(place).data.trim())
						return [scrollWidth - clientWidth, [...classes].filter((name) => known.has(name)), written.filter((text) => /["'`]\s*\/?>$/.test(text))]
					}, bareClasses)
					if (overflow > 0) problems.push(`${overflow}px wider than the screen`)
					if (bare.length) problems.push(`without prefix: ${bare.join(', ')}`)
					if (loose.length) problems.push(`loose code: ${loose[0]}`)
					found.push(...problems.map((problem) => `${route}: ${problem}`))
					await page.close()
				}
			}),
		)

		assert.ok(routes.length > 100)
		// The example of an image that does not load.
		assert.deepEqual(
			found.filter((problem) => !/missing\.svg|^\/(?:avatar|image): Failed to load resource/.test(problem)),
			[],
		)
	})
}

describe('what opens', () => {
	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })))
	after(() => context.close())

	// What goes in the body of a dialog without `form`, and what has the focus after opening it.
	const focusCases = [
		['the first field', '<p>Texto</p><input id="target">', 'target'],
		['the radio that is chosen', '<input type="radio" name="r"><input type="radio" name="r" checked id="target">', 'target'],
		['not a link that is out of sight', '<p style="flex: none; height: 120rem">Texto</p><a href="#x" id="far">Condiciones</a>', ''],
	]

	for (const [what, html, expected] of focusCases) {
		test(`a dialog without a form gives the focus to what is of use: ${what}`, async () => {
			const { page, problems } = await open(context, '/modal')
			await page.locator('#payment .ui-card-body').evaluate((body, content) => (body.innerHTML = content), html)
			await page.locator('[commandfor="payment"][command="show-modal"]').click()
			await page.waitForFunction(() => document.activeElement.closest('#payment'))
			await page.waitForTimeout(100)

			assert.equal(await page.evaluate(() => document.activeElement.id), expected)
			assert.deepEqual(problems, [])
			await page.close()
		})
	}

	test('a dialog with nothing to fill in but a chat in its footer gives it the focus', async () => {
		const { page, problems } = await open(context, '/modal')
		await page.locator('[commandfor="talk"][command="show-modal"]').click()

		const text = page.getByRole('dialog', { name: 'Marta Ruiz' }).getByRole('textbox')
		await page.waitForFunction((element) => element === document.activeElement, await text.elementHandle())

		assert.deepEqual(problems, [])
		await page.close()
	})

	test('the line of the focus of what comes first under the header of a card that scrolls is not cut', async () => {
		const { page, problems } = await open(context, '/modal')
		await page.getByRole('button', { name: 'Buscar un cliente' }).click()
		const search = page.getByRole('searchbox', { name: 'Buscar' })
		await search.waitFor()

		const { gap, room } = await search.evaluate((input) => {
			const body = input.closest('.ui-card-body')
			const { top } = body.firstElementChild.getBoundingClientRect()
			return { gap: top - body.previousElementSibling.getBoundingClientRect().bottom, room: top - body.getBoundingClientRect().top }
		})

		// The base line of the focus, the one that sticks out the most: 2px at 2px from what has it.
		assert.ok(room >= 4, `only ${room}px over it before it is cut`)
		assert.equal(gap, 0, 'it moved away from the header')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a list without surface goes from side to side of a card with little padding, without making it scroll sideways', async () => {
		const { page, problems } = await open(context, '/popover')
		await page.getByRole('button', { name: 'Lugares' }).click()
		const row = page.locator('#places .ui-item').first()
		await row.waitFor()

		const { extra, left, right, text } = await row.evaluate((item) => {
			const body = item.closest('#places > .ui-card > .ui-card-body')
			const [box, around] = [item, body].map((element) => element.getBoundingClientRect())
			const title = body.previousElementSibling.querySelector('.ui-card-title')
			const text = item.querySelector('.ui-item-title').getBoundingClientRect().left - title.getBoundingClientRect().left
			return { extra: body.scrollWidth - body.clientWidth, left: box.left - around.left, right: around.right - box.right, text }
		})

		assert.equal(extra, 0, 'it scrolls sideways')
		assert.deepEqual([left, right], [0, 0], 'the row does not reach the sides')
		assert.equal(text, 0, 'its text is not in line with the title')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a file that was chosen is still there after opening its dialog again', async () => {
		const { page, problems } = await open(context, '/modal')
		await page.locator('#payment .ui-card-body').evaluate((body) => (body.innerHTML = '<input type="file" id="file">'))
		await page.locator('#file').setInputFiles({ buffer: Buffer.from('a'), mimeType: 'text/plain', name: 'a.txt' })
		await page.locator('[commandfor="payment"][command="show-modal"]').click()
		await page.waitForFunction(() => document.activeElement.id === 'file')
		await page.waitForTimeout(100)

		assert.equal(await page.locator('#file').evaluate((input) => input.files.length), 1)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a page as tall as the screen gives its height to its content, also with a dialog after it', async () => {
		const { page } = await open(context, '/demo/dashboard/whatsapp')
		const [content, whole] = await page.locator('.ui-page[data-fill]').evaluate((element) => {
			element.innerHTML = '<div></div><dialog></dialog>'
			return [element.firstElementChild.clientHeight, element.clientHeight]
		})

		assert.equal(content, whole)
		await page.close()
	})

	test('a modal of the app, by its name from the code, that Escape closes', async () => {
		const { page, problems } = await open(context, '/use-modal')
		const opener = page.locator('main .ui-section button').first()

		await opener.click()
		// Until its code arrives there is another one, with a spinner.
		await page.getByRole('dialog', { name: 'Nuevo contacto' }).waitFor()
		await pressEscape(page)
		await noDialogs(page)

		// The browser says that it closed a little later than it closes it, and only then does the focus go back to its button.
		const button = await opener.elementHandle()
		await page.waitForFunction((element) => element === document.activeElement, button, { timeout: 5000 })
		assert.deepEqual(problems, [])
	})

	// A password manager puts its menu over what is open, and gives up on a page that seems to fight for the place.
	test('nothing is over a page until there is something to show', async () => {
		const { page, problems } = await open(context, '/use-toast')
		const layers = () => page.evaluate(() => document.querySelectorAll(':popover-open, dialog[open]').length)
		const log = await page.locator('[role="log"]:not(dialog *)').elementHandle()

		assert.equal(await layers(), 0)

		await page.getByRole('button', { exact: true, name: 'Aviso' }).click()
		const notice = page.getByRole('log').getByText('Enlace copiado')
		await notice.waitFor()
		assert.equal(await layers(), 1, 'the notice is over the page')
		assert.ok(await notice.evaluate((element, place) => place.contains(element), log), 'it comes into a place that was already there')

		await page.getByRole('log').getByRole('button', { name: 'Cerrar' }).click()
		await notice.waitFor({ state: 'detached' })
		assert.equal(await layers(), 0)
		assert.deepEqual(problems, [])
	})

	test('a notice of a dialog comes out in it, and goes to the page when it closes', async () => {
		const { page, problems } = await open(context, '/use-toast')

		await page.getByRole('button', { exact: true, name: 'Compartir' }).click()
		const dialog = page.getByRole('dialog', { name: 'Compartir' })
		await dialog.getByRole('button', { name: 'Copiar el enlace' }).click()
		await dialog.getByRole('log').getByText('Enlace copiado').waitFor()
		await pressEscape(page)
		await noDialogs(page)

		assert.ok(await page.locator('[role="log"]:not(dialog *)').getByText('Enlace copiado').isVisible())
		assert.deepEqual(problems, [])
	})

	test('a notice of a drawer comes out between its header and its footer', async () => {
		const { page, problems } = await open(context, '/use-toast')

		await page.getByRole('button', { exact: true, name: 'Ajustes' }).click()
		const drawer = page.getByRole('dialog', { name: 'Ajustes' })
		await drawer.getByRole('button', { name: 'Guardar' }).click()
		const notice = drawer.getByRole('log').getByText('Ajustes guardados')
		await notice.waitFor()
		// It makes its room little by little.
		await page.waitForTimeout(400)
		const [end, start] = await Promise.all([drawer.locator('.ui-toasts').boundingBox(), drawer.locator('.ui-card-footer').boundingBox()])

		assert.ok(end.y + end.height <= start.y, `it ends at ${end.y + end.height}, and the footer starts at ${start.y}`)

		// As UIApp does with a place at the top.
		await drawer.locator('.ui-toasts').evaluate((layer) => (layer.dataset.wide = 'top-right'))
		const [top, header] = await Promise.all([drawer.locator('.ui-toasts').boundingBox(), drawer.locator('.ui-drawer-card > .ui-card-header').boundingBox()])
		assert.ok(top.y >= header.y + header.height, `it starts at ${top.y}, and the header ends at ${header.y + header.height}`)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('the notices come out where the app says', async () => {
		const { page, problems } = await open(context, '/use-toast')

		for (const [name, isAt] of [
			['Arriba a la izquierda', ({ x, y }) => x < 100 && y < 200],
			['Arriba', ({ width, x, y }) => Math.abs(x + width / 2 - 720) < 10 && y < 200],
			['Abajo a la derecha', ({ width, x, y }) => x + width > 1400 && y > 700],
		]) {
			await page.locator('#donde-salen').getByRole('combobox').click()
			await page.getByRole('option', { exact: true, name }).click()
			await page.getByRole('button', { exact: true, name: 'Cobrar' }).click()
			const notice = page.locator('.ui-toasts')
			await notice.waitFor()
			await page.waitForTimeout(400)
			const box = await notice.boundingBox()
			const bar = await page.locator('.ui-navbar').boundingBox()

			assert.ok(isAt(box), `${name}: ${JSON.stringify(box)}`)
			assert.ok(box.y >= bar.y + bar.height, 'it does not cover the bar of the page')
			await notice.getByRole('button', { name: 'Cerrar' }).click()
			await notice.waitFor({ state: 'detached' })
		}
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a dialog that only the code opens is not in the page until then, and keeps what was written in it', async () => {
		const { page, problems } = await open(context, '/modal')
		const dialogs = page.locator('dialog', { hasText: 'Publicar los cambios' })
		const opener = page.getByRole('button', { exact: true, name: 'Publicar' }).first()

		assert.equal(await dialogs.count(), 0)

		await opener.click()
		await page.getByRole('dialog', { name: 'Publicar los cambios' }).waitFor()
		assert.equal(await dialogs.locator('button:focus').innerText(), 'Publicar', 'the focus is in what it has inside')
		await dialogs.evaluate((dialog) => (dialog.dataset.kept = ''))
		await pressEscape(page)
		await noDialogs(page)
		await opener.click()

		assert.equal(await page.locator('dialog[open][data-kept]').count(), 1, 'it is the same one')
		assert.deepEqual(problems, [])
	})

	test('a question that fails says why, and can be answered again', async () => {
		const { page, problems } = await open(context, '/use-confirm')

		await page.getByRole('button', { name: 'Archivar un insumo' }).click()
		const dialog = page.getByRole('dialog', { name: '¿Archivar «Harina de trigo»?' })
		const accept = dialog.getByRole('button', { exact: true, name: 'Archivar' })
		await accept.click()
		await dialog.getByRole('alert').getByText('No se ha podido archivar: lo usan 3 recetas.').waitFor()

		assert.equal(await accept.getAttribute('aria-busy'), null)
		assert.deepEqual(problems, [], 'the server said no: there is nothing to report')
		await page.close()
	})

	test('a dialog that the server refuses to load says so, and there is nothing to report', async () => {
		const { page, problems } = await open(context, '/modal')

		await page.getByRole('button', { name: 'Ver un cliente borrado' }).click()
		await page.locator('#gone').getByRole('button', { name: 'Reintentar' }).waitFor()

		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a question that fails without being expected to is also reported', async () => {
		const { page, problems } = await open(context, '/use-confirm')

		await page.getByRole('button', { name: 'Enviar el boletín' }).click()
		const dialog = page.getByRole('dialog', { name: '¿Enviar el boletín?' })
		await dialog.getByRole('button', { exact: true, name: 'Enviar' }).click()
		await dialog.getByRole('alert').waitFor()

		assert.ok(
			problems.some((problem) => problem.includes('The first one fails')),
			String(problems),
		)
		await page.close()
	})

	test('a select, which is chosen with the keyboard', async () => {
		const { page, problems } = await open(context, '/select')
		const select = page.locator('main [role="combobox"]').first()
		const old = await select.innerText()

		await select.focus()
		await page.keyboard.press('Enter')
		await page.locator('[role="listbox"]:visible').waitFor()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await page.locator('[role="listbox"]:visible').waitFor({ state: 'detached' })

		assert.notEqual(await select.innerText(), old)
		assert.deepEqual(problems, [])
	})

	test('a select, where what is chosen before the browser says that it is open closes it too', async () => {
		const { page } = await open(context, '/select')
		const select = page.locator('main [role="combobox"]').first()

		await select.evaluate((button) => {
			button.click()
			document.getElementById(button.getAttribute('aria-controls')).querySelector('[role="option"]:not([aria-selected="true"])').click()
		})

		await page.locator('[role="listbox"]:visible').waitFor({ state: 'detached', timeout: 5000 })
	})

	for (const [name, route, opener, viewport] of [
		['a drawer', '/drawer', 'main button[command="show-modal"]', { height: 900, width: 1440 }],
		['the menu of a phone', '/demo/site', 'header button[command="show-modal"]', { height: 800, width: 390 }],
	]) {
		test(`${name} that is opened before the page has its JavaScript, which goes on open and closes`, async () => {
			const page = await context.newPage()
			await page.setViewportSize(viewport)
			const problems = []
			page.on('pageerror', (error) => problems.push(String(error)))
			page.on('console', (message) => message.type() === 'error' && !KNOWN.test(message.text()) && problems.push(message.text()))
			let load
			const isLoaded = new Promise((done) => (load = done))
			await page.route(/\.js$/, async (request) => {
				await isLoaded
				await request.continue()
			})
			await page.goto(origin + route, { waitUntil: 'commit' })

			await page.locator(opener).first().click()
			await page.locator('dialog[open]').waitFor()
			load()
			await page.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached' })

			assert.equal(await page.locator('dialog[open]').count(), 1)
			await pressEscape(page)
			await noDialogs(page)
			assert.deepEqual(problems, [])
		})
	}

	test('a page that is painted before it has its JavaScript, and a select that is opened then and stays open', async () => {
		const page = await context.newPage()
		let load
		const isLoaded = new Promise((done) => (load = done))
		await page.route(/\.js$/, async (request) => {
			await isLoaded
			await request.continue()
		})
		await page.goto(`${origin}/select`, { waitUntil: 'commit' })
		const select = page.locator('main [role="combobox"]').first()
		await select.waitFor()
		// With `position-try-fallbacks` or `anchor-size()` in a closed popover, WebKit paints nothing until it has all the
		// JavaScript. And with `waitForFunction`, it says that it is painted when it is not.
		const isPainted = () => page.evaluate(() => globalThis.performance.getEntriesByName('first-contentful-paint').length > 0)
		const limit = Date.now() + 5000
		while (!(await isPainted()) && Date.now() < limit) await page.waitForTimeout(100)
		assert.ok(await isPainted(), 'the text of the server is in sight')
		const old = await select.innerText()

		await select.click()
		await page.locator('[role="listbox"]:visible').waitFor()
		load()
		await page.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached' })
		await page.locator('main [role="combobox"][aria-expanded="true"]').waitFor()
		await page.locator('[role="option"][aria-selected="false"]:visible').first().click()
		await page.locator('[role="listbox"]:visible').waitFor({ state: 'detached' })

		assert.notEqual(await select.innerText(), old)
	})

	test('the search of pages, with Ctrl K, which goes to one', async () => {
		const { page, problems } = await open(context, '/button')

		await page.keyboard.press('Control+k')
		await page.locator('dialog[open] input').fill('tabs')
		await page.keyboard.press('Enter')
		await page.waitForURL(/tabs$/)

		assert.deepEqual(problems, [])
	})
})

test('a number stays as it was written, and only its decimals round it', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/number-input')
	const cases = [
		['without a step', 'Vacío', '9,99', '9,99'],
		['that a step of 15 would not reach', 'Duración', '1250,5', '1250,5'],
		['with more decimals than its step', 'Peso', '72,25', '72,25'],
		['with two decimals', 'Precio', '6,9', '6,90'],
		['that is only counted whole', 'Usuarios', '2,7', '3'],
	]

	for (const [name, label, written, shown] of cases) {
		const field = page.getByRole('spinbutton', { exact: true, name: label })
		await field.fill(written)
		await field.blur()
		assert.equal((await field.inputValue()).replaceAll('.', ''), shown, name)
	}

	// Key by key, as somebody does it.
	const price = page.getByRole('spinbutton', { exact: true, name: 'Precio' })
	await price.fill('0')
	await price.blur()
	await price.click()
	await page.keyboard.type('1250,50')
	await price.blur()
	assert.equal(await price.inputValue(), '1250,50', 'over a zero')
	const seats = page.getByRole('spinbutton', { exact: true, name: 'Usuarios' })
	await seats.fill('')
	await page.keyboard.type('9,99')
	await seats.blur()
	assert.equal(await seats.inputValue(), '10', 'with a comma where only whole numbers go')

	// A tap to write another amount, and a second one to correct a digit.
	await price.fill('50')
	await price.blur()
	await price.click()
	await page.waitForTimeout(50)
	await page.keyboard.type('5')
	await price.blur()
	assert.equal(await price.inputValue(), '5,00', 'over what there was')
	await price.click()
	await page.waitForTimeout(50)
	await price.click()
	await page.waitForTimeout(50)
	assert.equal(await price.evaluate((input) => input.selectionStart === input.selectionEnd), true, 'the second click leaves the cursor')

	await price.fill('50,009,99')
	await price.blur()
	assert.equal(await price.inputValue(), '50,009,99', 'what is not a number is not erased')
	assert.equal(await price.getAttribute('aria-invalid'), 'true')
	await price.fill('9,99')
	await price.blur()
	assert.equal(await price.inputValue(), '9,99')
	assert.notEqual(await price.getAttribute('aria-invalid'), 'true')

	assert.deepEqual(problems, [])
	await context.close()
})

test('a number that is not understood is not sent, and is not there the next time', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/number-input')
	const field = (name) => page.getByRole('spinbutton', { exact: true, name })
	const isCustomError = (input) => input.validity.customError
	const send = page.getByRole('button', { name: 'Enviar' })
	const sent = page.getByText('Presupuesto enviado')

	// Without `useForm` it is the browser that stops the form.
	await field('Vacío').fill('1,2,3')
	assert.equal(await field('Vacío').evaluate(isCustomError), true)
	await field('Vacío').fill('1,2')
	assert.equal(await field('Vacío').evaluate(isCustomError), false)

	await page.getByRole('textbox', { name: 'Proyecto' }).fill('Tienda')
	await field('Importe').fill('500')
	const discount = field('Descuento pactado')
	await discount.fill('1,2,3')
	await discount.blur()
	await send.click()
	assert.equal(await send.isEnabled(), true, 'it does not go out')
	assert.equal(await discount.evaluate((input) => input === document.activeElement), true, 'the focus goes to it')
	assert.equal(await discount.getAttribute('aria-invalid'), 'true')
	// The same with Enter, which sends it without leaving the field.
	await page.keyboard.press('Enter')
	await page.waitForTimeout(100)
	assert.equal(await discount.isEditable(), true)
	assert.equal(await sent.count(), 0)

	await discount.fill('12')
	await send.click()
	await sent.first().waitFor()
	assert.equal(await discount.inputValue(), '', 'it is empty again')

	// `reset` leaves the same `null` that it already had.
	await discount.fill('1,2,3')
	await discount.blur()
	await field('Importe').fill('500')
	await page.getByRole('textbox', { name: 'Proyecto' }).fill('Tienda')
	await page.getByRole('button', { name: 'Vaciar' }).click()
	await page.waitForFunction((input) => input.value === '', await discount.elementHandle())
	assert.notEqual(await discount.getAttribute('aria-invalid'), 'true')

	const opener = page.getByRole('button', { name: 'En un modal' })
	await opener.click()
	await field('Gasto mensual').fill('1,2,3')
	await pressEscape(page)
	await noDialogs(page)
	await opener.click()
	await page.waitForFunction((input) => input.value === '', await field('Gasto mensual').elementHandle())
	assert.notEqual(await field('Gasto mensual').getAttribute('aria-invalid'), 'true')

	assert.deepEqual(problems, [])
	await context.close()
})

test('a number that is not understood does not stop the form once it is out of sight', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/demo/dashboard/pos')
	await page.getByRole('list', { name: 'Productos' }).getByRole('button').first().click()
	await page
		.getByRole('button', { name: /^Cobrar/ })
		.first()
		.click()
	const dialog = page.getByRole('dialog', { name: /^Cobrar/ })
	await dialog.getByRole('spinbutton', { name: 'Recibido' }).fill('1,2,3')

	await dialog.getByText('Tarjeta', { exact: true }).click()
	await dialog.getByRole('button', { name: /^Cobrar/ }).click()

	await page.getByRole('dialog', { name: 'Venta cobrada' }).waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('what is written to a client stays in their conversation, and is sent from it', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/demo/dashboard/whatsapp?chat=1')
	const boxFor = (name) => page.getByRole('textbox', { name: `Mensaje para ${name}` })
	await boxFor('Ana Rojas').fill('El jueves a las cuatro.')

	await page.getByRole('button', { name: 'Luis Medina' }).click()
	assert.equal(await boxFor('Luis Medina').inputValue(), '')
	await page.goBack()
	assert.equal(await boxFor('Ana Rojas').inputValue(), 'El jueves a las cuatro.')
	await boxFor('Ana Rojas').press('Enter')

	await page.getByRole('article').filter({ hasText: 'El jueves a las cuatro.' }).waitFor()
	assert.equal(await boxFor('Ana Rojas').inputValue(), '')
	assert.deepEqual(problems, [])
	await context.close()
})

/** What can be done with a message of WhatsApp, chosen in its menu. */
const chooseInMessage = async (page, text, option) => {
	const message = page.getByRole('article').filter({ hasText: text }).last()
	await message.hover()
	await message.getByRole('button', { name: 'Opciones del mensaje' }).click()
	// The one before may still be on its way out.
	await page.locator(':popover-open').getByRole('menuitem', { name: option }).click()
}

test('a message of ours is changed and taken back, and what was being written waits', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/demo/dashboard/whatsapp?chat=1')
	const messages = page.getByRole('article')
	const box = page.getByRole('textbox', { name: 'Mensaje para Ana Rojas' })
	await box.fill('El jueves a las cinco.')
	await box.press('Enter')
	await messages.filter({ hasText: 'El jueves a las cinco.' }).getByText('Enviado').waitFor()
	await box.fill('Otra cosa')

	await chooseInMessage(page, 'El jueves a las cinco.', 'Editar')
	const editor = page.getByRole('textbox', { name: 'Mensaje corregido' })
	assert.equal(await editor.inputValue(), 'El jueves a las cinco.')
	await editor.fill('El jueves a las seis.')
	await editor.press('Enter')
	await messages.filter({ hasText: 'El jueves a las seis.' }).getByText('Editado').waitFor()
	assert.equal(await box.inputValue(), 'Otra cosa')

	await chooseInMessage(page, 'El jueves a las seis.', 'Eliminar…')
	await page.getByRole('button', { name: 'Eliminar para todos' }).click()
	await messages.filter({ hasText: 'Eliminaste este mensaje' }).waitFor()
	assert.equal(await messages.filter({ hasText: 'El jueves a las seis.' }).count(), 0)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a message of a client is reacted to, answered and taken out of here', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/demo/dashboard/whatsapp?chat=2')
	const messages = page.getByRole('article')

	await chooseInMessage(page, '2,40 de ancho', 'Me gusta')
	await messages.filter({ hasText: '2,40 de ancho' }).getByText('👍').first().waitFor()
	await chooseInMessage(page, '2,40 de ancho', 'Responder')
	await page.locator('textarea:focus').fill('Anotado.')
	await page.keyboard.press('Enter')
	await messages.filter({ hasText: 'Anotado.' }).filter({ hasText: '2,40 de ancho' }).waitFor()

	await chooseInMessage(page, '¿Hacen estanterías', 'Eliminar…')
	assert.equal(await page.getByRole('button', { name: 'Eliminar para todos' }).count(), 0)
	await page.getByRole('button', { name: 'Eliminar para mí' }).click()
	await noDialogs(page)
	assert.equal(await messages.filter({ hasText: '¿Hacen estanterías' }).count(), 0)
	await page.locator('[role="log"]:focus').waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('what is answered is left with Escape or with its button, and what was written stays', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/composer')
	const box = page.getByRole('textbox', { name: 'Respuesta' })
	const leave = page.getByRole('button', { name: 'No responder a este mensaje' })
	const isFocused = () => box.evaluate((field) => field === document.activeElement)
	await box.fill('Sí, esta tarde.')

	await box.press('Escape')
	await leave.waitFor({ state: 'detached' })
	assert.equal(await box.inputValue(), 'Sí, esta tarde.')

	await page.getByRole('button', { name: 'Responder a Ana' }).click()
	await leave.click()
	await leave.waitFor({ state: 'detached' })
	assert.equal(await isFocused(), true)
	assert.deepEqual(problems, [])
	await context.close()
})

test('what is attached inside a bubble is not stuck together', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/message')
	const gap = await page
		.locator('#todo-en-la-burbuja .ui-message-files')
		.first()
		.evaluate(({ firstElementChild, lastElementChild }) => lastElementChild.getBoundingClientRect().top - firstElementChild.getBoundingClientRect().bottom)
	assert.equal(gap, 4)
	await context.close()
})

test('a message without a bubble has no background, also one of ours', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/message')
	const color = await page
		.locator('.ui-message-own.ui-message-plain .ui-message-bubble')
		.first()
		.evaluate((bubble) => getComputedStyle(bubble).backgroundColor)
	assert.equal(color, 'rgba(0, 0, 0, 0)')
	await context.close()
})

test('a message that arrived is told from one that was only sent and from one that was read', async () => {
	const context = await browser.newContext()
	const { page, problems } = await open(context, '/message')
	const looks = await page.locator('.ui-message-status').evaluateAll((all) => Object.fromEntries(all.map((element) => [element.innerText.trim() || element.textContent.trim(), [element.querySelector('svg').innerHTML, getComputedStyle(element).color]])))
	const { Entregado: delivered, Enviado: sent, Leído: read } = looks

	assert.deepEqual([delivered[0] === read[0], delivered[1] === sent[1]], [true, true], 'the two marks of read, in the color of sent')
	assert.notDeepEqual(delivered, sent)
	assert.notDeepEqual(delivered, read)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a field that can be null is null again once it is emptied', async () => {
	const context = await browser.newContext()
	const { page, problems } = await open(context, '/select')
	const section = page.locator('#que-puede-ser-null')
	const day = section.getByRole('textbox', { name: 'Día de entrega' })
	const plan = section.getByRole('combobox', { name: 'Plan contratado' })
	const saved = async (control) => (await control.evaluate((element) => document.getElementById(element.getAttribute('aria-describedby')).innerText)).replace('Se guarda como ', '')

	assert.deepEqual([await saved(day), await saved(plan)], ['null', '"team"'])
	await day.fill('27/12/2026')
	assert.equal(await saved(day), '"2026-12-27"')

	await day.fill('')
	await plan.press('Delete')

	assert.deepEqual([await saved(day), await saved(plan)], ['null', 'null'])
	assert.deepEqual(problems, [])
	await context.close()
})

test('the search of a combobox keeps the focus while the arrows go around its options, and Enter chooses', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/combobox')
	const box = page.locator('#estados').getByRole('combobox', { exact: true, name: 'País' })
	await box.press('Enter')
	const search = page.getByRole('combobox', { name: 'Buscar en País' })
	await search.waitFor()
	await page.keyboard.type('an')
	const names = (await page.getByRole('option').allInnerTexts()).map((name) => name.trim())
	const marked = () => search.evaluate((input) => document.getElementById(input.getAttribute('aria-activedescendant')).textContent.trim())

	assert.ok(names.length > 2)
	assert.equal(await marked(), names[0])
	await page.keyboard.press('ArrowDown')
	assert.equal(await marked(), names[1])
	await page.keyboard.press('ArrowUp')
	await page.keyboard.press('ArrowUp')
	assert.equal(await marked(), names.at(-1))
	assert.ok(await search.evaluate((input) => input === document.activeElement))
	await page.keyboard.press('Enter')

	await search.waitFor({ state: 'hidden' })
	assert.equal((await box.innerText()).trim(), names.at(-1))
	assert.deepEqual(problems, [])
	await context.close()
})

describe('a field with suggestions', () => {
	let context

	before(async () => {
		context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	})

	after(() => context.close())

	const markedBy = (field) => field.evaluate((input) => document.getElementById(input.getAttribute('aria-activedescendant'))?.textContent.trim() ?? null)

	test('keeps the focus while the arrows mark, and Enter chooses the marked one or else sends the form with what is written', async () => {
		const { page, problems } = await open(context, '/autocomplete')
		const section = page.locator('#en-un-formulario')
		const name = section.getByRole('textbox', { name: 'Nombre' })
		const job = section.getByRole('combobox', { name: 'Oficio' })
		const list = page.getByRole('listbox', { name: 'Oficio' })
		const sent = section.getByRole('status').filter({ hasText: 'Enviado' })
		await name.fill('Ana')

		await job.pressSequentially('er')
		await list.waitFor()
		assert.equal(await markedBy(job), null)
		await page.keyboard.press('ArrowDown')
		const first = await markedBy(job)
		assert.equal(first, (await list.getByRole('option').first().innerText()).trim())
		assert.ok(await job.evaluate((input) => input === document.activeElement))
		await page.keyboard.press('Enter')
		await list.waitFor({ state: 'hidden' })
		assert.equal(await job.inputValue(), first)
		assert.equal(await sent.count(), 0, 'choosing does not send the form')

		await job.fill('xyz')
		await list.waitFor({ state: 'hidden' })
		assert.equal(await job.getAttribute('aria-expanded'), 'false')
		await page.keyboard.press('Enter')

		await sent.filter({ hasText: 'Enviado: Ana, xyz.' }).waitFor()
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('opens with pasted text, waits for an IME to end, and closes when the app changes the value', async () => {
		const { page, problems } = await open(context, '/autocomplete')
		const job = page.locator('#estados').getByRole('combobox', { exact: true, name: 'Oficio' })
		const list = page.getByRole('listbox', { exact: true, name: 'Oficio' })
		await job.focus()

		// As a paste: all the text at once, without keys.
		await page.keyboard.insertText('in')
		await list.waitFor()
		await page.keyboard.press('ArrowDown')
		await job.dispatchEvent('keydown', { isComposing: true, key: 'Enter' })
		assert.equal(await job.inputValue(), 'in', 'the Enter that ends a composition does not choose')
		// Without a press, which would close it by being outside.
		await page.getByRole('button', { name: 'Vaciar el oficio desde fuera' }).evaluate((button) => button.click())

		await list.waitFor({ state: 'hidden' })
		assert.equal(await job.inputValue(), '')
		assert.equal(await job.getAttribute('aria-expanded'), 'false')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('in a dialog, Escape closes the list without erasing the text, and only the next one closes the dialog', async () => {
		const { page, problems } = await open(context, '/autocomplete')
		await page.getByRole('button', { name: 'Nuevo contacto' }).click()
		const dialog = page.getByRole('dialog', { name: 'Nuevo contacto' })
		const job = dialog.getByRole('combobox', { name: 'Oficio' })
		const list = page.getByRole('listbox', { name: 'Oficio' })
		await job.pressSequentially('pin')
		await list.waitFor()

		await page.keyboard.press('Escape')

		await list.waitFor({ state: 'hidden' })
		assert.equal(await job.inputValue(), 'pin')
		assert.equal(await page.locator('dialog[open]').count(), 1)
		assert.equal(await dialog.getByRole('button', { name: 'Seguir editando' }).count(), 0)
		await job.press('ArrowDown')
		await list.getByRole('option', { name: 'Pintor' }).click()
		assert.equal(await job.inputValue(), 'Pintor')
		assert.ok(await job.evaluate((input) => input === document.activeElement))
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('asks the server, says which one was chosen, and lets go on writing when it fails', async () => {
		const { page, problems } = await open(context, '/autocomplete')
		const section = page.locator('#desde-el-servidor')
		const client = section.getByRole('combobox', { name: 'Cliente' })
		await client.pressSequentially('car')
		await page.getByRole('option', { name: 'Carla Méndez' }).click()
		assert.equal(await client.inputValue(), 'Carla Méndez')
		await section.getByText('El último elegido: client-5.').waitFor()

		const failing = section.getByRole('combobox', { name: 'Falla una vez de cada dos' })
		await failing.pressSequentially('ana')
		await section.getByRole('status').filter({ hasText: 'No se han podido cargar las sugerencias.' }).waitFor()
		assert.equal(await failing.getAttribute('aria-expanded'), 'false')
		await failing.press('ArrowDown')

		await page.getByRole('option', { name: 'Ana Rojas' }).waitFor()
		assert.equal(await failing.inputValue(), 'ana')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('on a short phone, puts the list where it is seen whole, with options as tall as a finger', async () => {
		const phone = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce', viewport: { height: 480, width: 375 } })
		const { page, problems } = await open(phone, '/autocomplete')
		const job = page.locator('#en-un-formulario').getByRole('combobox', { name: 'Oficio' })
		// At the bottom of what is seen, as over a keyboard.
		await job.evaluate((input) => window.scrollBy(0, input.getBoundingClientRect().bottom - window.innerHeight + 8))
		await job.click()
		const list = page.getByRole('listbox', { name: 'Oficio' })
		await list.waitFor()

		const [field, options, option] = await Promise.all([job, list, list.getByRole('option').first()].map((element) => element.boundingBox()))

		assert.ok(options.y >= 0 && options.y + options.height <= field.y, `the list goes from ${options.y} to ${options.y + options.height}, and the field starts at ${field.y}`)
		assert.ok(option.height >= 44, `${option.height}px`)
		assert.equal(await job.evaluate((input) => getComputedStyle(input).fontSize), '16px')
		assert.deepEqual(problems, [])
		await phone.close()
	})
})

test('a control in a form tells what is chosen, once the form has it', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/select')
	const section = page.locator('#en-un-formulario')
	const plan = section.getByRole('combobox', { name: 'Plan' })

	await plan.press('Enter')
	await page.getByRole('option', { name: /^Equipo/ }).click()

	await section.getByText('El plan ahora es «team», y el del formulario, «team».').waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('a code that is rejected and emptied is written again from the first box', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/input-otp')
	const section = page.locator('#que-se-vacia-si-no-es')
	const code = section.getByRole('textbox', { name: 'Código de la puerta' })
	const active = () => section.locator('.ui-otp-box').evaluateAll((boxes) => boxes.flatMap((box, place) => ('active' in box.dataset ? [place] : [])))

	await code.pressSequentially('654321')
	// A browser does not always say it, such as in a page that is not in sight.
	await page.evaluate(() => window.addEventListener('selectionchange', (event) => event.stopImmediatePropagation(), true))
	assert.deepEqual(await active(), [5])
	await page.waitForFunction((input) => input.value === '', await code.elementHandle())

	assert.deepEqual(await active(), [0])
	assert.ok(await code.evaluate((input) => input === document.activeElement))
	assert.deepEqual(problems, [])
	await context.close()
})

test('a drawing keeps its size where its container has none', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/site')

	const width = await page.evaluate(() => {
		const container = document.createElement('div')
		container.style.width = '0'
		container.innerHTML = '<svg style="overflow: visible; width: 1px; height: 1px"></svg>'
		document.body.append(container)
		return container.firstElementChild.getBoundingClientRect().width
	})

	assert.equal(width, 1)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a help that is hidden still describes its control, and takes no room', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/checkbox')
	const section = page.locator('#junto-a-otros-controles')
	const heightOf = async (name) => (await section.locator('.ui-field', { has: page.getByRole('switch', { name }) }).boundingBox()).height

	await section.getByRole('switch', { description: 'Avisa cuando llega un pedido.', name: 'Sonido' }).waitFor()

	assert.equal(await heightOf('Sonido'), await heightOf('Archivados'))
	assert.deepEqual(problems, [])
	await context.close()
})

test('a file that is left out is told to who has the field', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/file-input')
	const section = page.locator('#varios')

	await section.getByLabel('Documentos').setInputFiles([
		{ buffer: Buffer.from('a'), mimeType: 'application/pdf', name: 'acta.pdf' },
		{ buffer: Buffer.from('b'), mimeType: 'video/quicktime', name: 'video.mov' },
	])

	await section.getByText('Envíanos por correo: video.mov.').waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('a number without its buttons leaves no room for them, and the arrows still add', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/number-input')
	const section = page.locator('#sin-botones')
	const table = section.getByRole('spinbutton', { name: 'Mesa' })

	await table.press('ArrowUp')

	assert.equal(await table.inputValue(), '13')
	assert.equal(await section.getByRole('button').count(), 0)
	assert.ok(await table.evaluate((input) => getComputedStyle(input).paddingInlineEnd === getComputedStyle(input).paddingInlineStart))
	assert.deepEqual(problems, [])
	await context.close()
})

test('each step says to a screen reader whether it is done or pending', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/steps')
	const steps = page.locator('#volver-a-uno-hecho').getByRole('list', { name: 'Alta' }).getByRole('listitem')
	const said = async () => (await steps.locator('.ui-step-label').allTextContents()).map((text) => text.replace(/\s+/g, ' ').trim())
	const next = page.locator('#volver-a-uno-hecho').getByRole('button', { name: 'Continuar' })

	assert.deepEqual(await said(), ['Tienda', 'Envíos (pendiente)', 'Revisar (pendiente)'])

	await next.click()
	await page.locator('#volver-a-uno-hecho').getByRole('button', { name: 'Atrás' }).click()

	// Back at the first one: the second was reached, not done.
	assert.deepEqual(await said(), ['Tienda (hecho)', 'Envíos (pendiente)', 'Revisar (pendiente)'])
	assert.deepEqual(problems, [])
	await context.close()
})

test('an empty number starts where it is told to, with its buttons and with the arrows', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/number-input')
	const section = page.locator('#desde-donde-empieza')
	const year = section.getByRole('spinbutton', { name: 'Año de fabricación' })
	const written = async () => (await year.inputValue()).replace('.', '')

	await section.getByRole('button', { name: 'Restar' }).first().click()
	assert.equal(await written(), '2026', 'with a button')
	await year.press('ArrowUp')
	assert.equal(await written(), '2027')

	await year.fill('')
	await year.press('PageUp')
	assert.equal(await written(), '2026', 'with the keyboard')
	assert.deepEqual(problems, [])
	await context.close()
})

test('a second tap on a number leaves the cursor where it is, to correct a digit', async () => {
	const context = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce', viewport: { height: 800, width: 390 } })
	const { page, problems } = await open(context, '/number-input')
	const price = page.getByRole('spinbutton', { name: 'Precio' })
	const selection = () => price.evaluate((input) => [input.selectionStart, input.selectionEnd])
	await price.tap({ position: { x: 14, y: 10 } })
	const all = await selection()

	await price.tap({ position: { x: 14, y: 10 } })

	assert.deepEqual(
		[all, await selection()],
		[
			[0, 7],
			[0, 0],
		],
	)
	assert.deepEqual(problems, [])
	await context.close()
})

test('an option in a card is chosen wherever it is pressed, and has its name with a content of its own', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce' })
	const { page, problems } = await open(context, '/radio-group')
	const group = page.locator('#en-tarjetas').getByRole('radiogroup', { name: 'Envío' })
	const fast = group.getByRole('radio', { description: 'Mañana antes de las 14:00. 6,90 €.', exact: true, name: 'Urgente' })
	const card = group.locator('.ui-field', { has: page.getByRole('radio', { exact: true, name: 'Urgente' }) })
	const { height, width } = await card.boundingBox()

	await card.click({ position: { x: width - 4, y: height - 4 } })
	assert.ok(await fast.isChecked(), 'in its corner')

	await page.keyboard.press('ArrowRight')
	assert.ok(await group.getByRole('radio', { name: 'En la tienda' }).isChecked(), 'with the arrows')
	assert.deepEqual(problems, [])
	await context.close()
})

test('a calendar is moved by the keyboard from day to day and month to month, and by its arrows', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/calendar')
	const calendar = page.getByRole('group', { exact: true, name: 'Entrega' })
	const focused = () => page.evaluate(() => document.activeElement.value)

	await calendar.locator('button[tabindex="0"]').focus()
	for (const [key, day] of [
		['ArrowRight', '2026-12-25'],
		['ArrowDown', '2027-01-01'],
		['Home', '2026-12-28'],
		['End', '2027-01-03'],
		['ArrowLeft', '2027-01-02'],
		['PageUp', '2026-12-02'],
	]) {
		await page.keyboard.press(key)
		assert.equal(await focused(), day, key)
	}

	await calendar.getByRole('button', { name: 'Mes siguiente' }).click()
	await calendar.getByRole('grid', { name: 'enero de 2027' }).waitFor()
	await calendar.getByRole('button', { name: 'Mes anterior' }).click()
	await calendar.getByRole('grid', { name: 'diciembre de 2026' }).waitFor()

	assert.deepEqual(problems, [])
	await context.close()
})

test('a week is moved by the keyboard into the ones beside it, and what is under it is that of the chosen day', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/week-calendar')
	const week = page.getByRole('group', { exact: true, name: 'Citas de la semana' })
	const focused = () => page.evaluate(() => document.activeElement.value)
	const panel = week.locator('.ui-week-panel')

	await week.getByRole('radio', { checked: true, name: 'martes, 5 de enero de 2027, 3 citas' }).focus()
	await page.getByRole('group', { name: 'martes, 5 de enero de 2027, 3 citas' }).getByText('Nora Vidal').waitFor()
	for (const [key, day] of [
		['ArrowRight', '2027-01-06'],
		['End', '2027-01-10'],
		['ArrowRight', '2027-01-11'],
		['ArrowDown', '2027-01-12'],
		['PageDown', '2027-01-19'],
		['PageUp', '2027-01-12'],
		['Home', '2027-01-11'],
		['ArrowUp', '2027-01-10'],
		['ArrowRight', '2027-01-11'],
		['ArrowRight', '2027-01-12'],
	]) {
		await page.keyboard.press(key)
		assert.equal(await focused(), day, key)
		assert.equal(await week.getByRole('radio', { checked: true }).getAttribute('value'), day, key)
	}
	await panel.getByText('Sara Quiroga').waitFor()

	await week.getByRole('button', { name: 'Semana siguiente' }).click()
	await week.getByRole('radio', { checked: true, name: 'martes, 19 de enero de 2027' }).waitFor()
	await panel.getByText('Sin citas este día').waitFor()
	await week.getByRole('button', { name: 'Hoy' }).click()
	await panel.getByText('Nora Vidal').waitFor()

	const limited = page.getByRole('group', { exact: true, name: 'Reservas abiertas' })
	for (const name of ['Semana anterior', 'Hoy']) assert.equal(await limited.getByRole('button', { name }).getAttribute('aria-disabled'), 'true', name)
	await limited.getByRole('radio', { checked: true }).focus()
	for (const [key, day] of [
		['PageUp', '2027-01-06'],
		['ArrowLeft', '2027-01-06'],
		['PageDown', '2027-01-13'],
	]) {
		await page.keyboard.press(key)
		assert.equal(await focused(), day, key)
	}

	await page.getByRole('radiogroup', { name: 'dic 2026 – ene 2027' }).first().waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('a week has days as big as a finger, and keeps its height whatever they count', async () => {
	const context = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce', viewport: { height: 800, width: 360 } })
	// Another day than that of the server: it is what the page marks once it starts.
	await context.clock.setFixedTime(new Date(2027, 2, 10, 12))
	const { page, problems } = await open(context, '/week-calendar')

	await page.getByRole('group', { exact: true, name: 'Esta semana' }).locator('[aria-current="date"][value="2027-03-10"]').waitFor()

	const week = page.getByRole('group', { exact: true, name: 'Semana en un teléfono' })
	const strip = week.getByRole('radiogroup')
	const heightOf = () => week.evaluate((element) => element.offsetHeight)
	const days = () => strip.getByRole('radio').evaluateAll((all) => all.map((day) => [day.offsetWidth, day.offsetHeight]))
	const withCounts = await heightOf()
	for (const [width, height] of await days()) assert.ok(width >= 44 && height >= 44, `${width} x ${height}`)
	await week.getByRole('button', { name: 'Semana siguiente' }).click()
	await week.getByRole('radiogroup', { name: 'enero de 2027' }).waitFor()
	assert.equal(await heightOf(), withCounts)

	assert.deepEqual(problems, [])
	await context.close()
})

test('the line of the focus goes around a day that is filled, where it is seen, and inside the others', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/calendar')
	const offset = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineOffset)

	await page.getByRole('group', { exact: true, name: 'Vacaciones' }).locator('button[tabindex="0"]').focus()
	for (const [key, expected] of [
		['ArrowRight', '-2px'],
		['ArrowLeft', '2px'],
	]) {
		await page.keyboard.press(key)
		assert.equal(await offset(), expected, key)
	}

	const week = await open(context, '/week-calendar')
	await week.page.getByRole('group', { exact: true, name: 'Citas de la semana' }).getByRole('radio', { checked: true }).focus()
	await week.page.keyboard.press('ArrowRight')
	assert.equal(await week.page.evaluate(() => getComputedStyle(document.activeElement).outlineOffset), '2px')

	assert.deepEqual([...problems, ...week.problems], [])
	await context.close()
})

test('a month is written or chosen in a year, within its limits', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/date-input')
	const section = page.locator('#un-mes')
	const field = section.getByRole('textbox', { name: 'Mes de cierre' })
	const year = section.getByRole('grid').filter({ visible: true })
	const at = () => page.evaluate(() => document.activeElement.textContent.trim())

	await field.fill('')
	await field.pressSequentially('122026')
	assert.equal(await field.inputValue(), '12/2026')
	await field.blur()
	await section.getByText('Tiene que ser 10/2026 o antes.').waitFor()

	await field.fill('052026')
	await field.press('ArrowDown')
	await year.waitFor()
	assert.equal(await at(), 'mayo', 'it opens on what was written')
	await page.keyboard.press('ArrowDown')
	assert.equal(await at(), 'agosto')
	await page.keyboard.press('ArrowDown')
	assert.equal(await at(), 'octubre', 'it does not go past the last one')
	assert.equal(await year.getByRole('button', { name: 'noviembre' }).getAttribute('aria-disabled'), 'true')
	await page.keyboard.press('Home')
	await page.keyboard.press('ArrowUp')
	await page.keyboard.press('Enter')
	assert.equal(await field.inputValue(), '07/2026')
	await year.waitFor({ state: 'hidden' })
	assert.deepEqual(problems, [])
	await context.close()
})

test('the first pane of a split is never narrower than its least width, however it is moved', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/split-view')
	const bar = page.locator('#con-un-ancho-minimo').getByRole('separator')
	await bar.scrollIntoViewIfNeeded()
	const state = () =>
		bar.evaluate((element) => {
			const share = (element.previousElementSibling.clientWidth / element.parentElement.clientWidth) * 100
			return { isSaid: Math.abs(share - Number(element.getAttribute('aria-valuenow'))) < 1, width: element.previousElementSibling.clientWidth }
		})
	const least = { isSaid: true, width: 288 }
	assert.deepEqual(await state(), least, 'on arriving')

	await bar.press('End')
	assert.ok((await state()).width > 288, 'it can be wider')
	await bar.press('Home')
	assert.deepEqual(await state(), least, 'with the keyboard')

	const { height, x, y } = await bar.boundingBox()
	await page.mouse.move(x, y + height / 2)
	await page.mouse.down()
	await page.mouse.move(x + 60, y + height / 2)
	assert.ok((await state()).width > 288, 'it follows the pointer')
	await page.mouse.move(x - 200, y + height / 2)
	await page.mouse.up()
	assert.deepEqual(await state(), least, 'dragging it')
	assert.deepEqual(problems, [])
	await context.close()
})

test('a split says whether only one of its panes is seen, by its own width', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/split-view')
	const section = page.locator('#lista-y-detalle')
	const marked = section.locator('[data-selected]')
	const first = section.getByRole('heading', { name: 'Fecha de entrega' })

	await first.waitFor()
	assert.equal(await marked.count(), 1, 'side by side, the first one is open')

	await page.setViewportSize({ height: 900, width: 500 })
	// Alone, nothing is open.
	await marked.waitFor({ state: 'detached' })

	await page.setViewportSize({ height: 900, width: 1440 })
	await first.waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('a client who has not written for a day is only sent a template, until they answer', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/demo/dashboard/whatsapp?chat=4')
	const box = page.getByRole('textbox', { name: 'Mensaje para Pablo Soto' })
	assert.equal(await box.count(), 0)

	await page.getByRole('button', { name: 'Elegir una plantilla' }).click()
	const dialog = page.getByRole('dialog', { name: 'Enviar una plantilla' })
	await dialog.getByRole('radio', { name: 'Pedido listo' }).check()
	await dialog.getByRole('button', { name: 'Enviar la plantilla' }).click()

	await page.getByRole('article').filter({ hasText: 'Tu pedido ya está listo.' }).waitFor()
	await box.waitFor()
	assert.deepEqual(problems, [])
	await context.close()
})

test('a dialog that is saving lets the app leave, and asks who closes the tab', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/modal')
	const asked = []
	page.on('dialog', (dialog) => {
		asked.push(dialog.type())
		void dialog.dismiss()
	})
	const publish = async () => {
		await page.getByRole('button', { exact: true, name: 'Publicar' }).first().click()
		await page.getByRole('dialog', { name: 'Publicar los cambios' }).getByRole('button', { name: 'Publicar' }).click()
	}

	await publish()
	await page.close({ runBeforeUnload: true })
	await page.waitForTimeout(500)
	assert.deepEqual(asked, ['beforeunload'], 'closing the tab would cut it off')

	await noDialogs(page)
	await publish()
	await page.evaluate(() => location.assign('/button'))
	await page.waitForURL('**/button')
	assert.deepEqual(asked, ['beforeunload'], 'it is the app that leaves')

	await context.close()
})

test('a text with another name is as wide as without it', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/button')

	const widths = await page.locator('#con-otro-nombre .lab-row .ui-button').evaluateAll((buttons) => buttons.map((button) => button.offsetWidth))

	assert.equal(widths.length, 4)
	assert.equal(widths[0], widths[1], 'medium')
	assert.equal(widths[2], widths[3], 'small')
	await context.close()
})

describe('what has nothing', () => {
	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })))
	after(() => context.close())

	test('its parts stay together, in the middle, in a box that is taller than them', async () => {
		const { page } = await open(context, '/empty')

		const space = await page.evaluate(() => {
			const empty = document.querySelector('main .ui-empty:has(> .ui-empty-icon):has(> .ui-empty-actions)')
			const box = document.createElement('div')
			box.style.cssText = 'display: grid; height: 600px'
			empty.before(box)
			box.append(empty)
			const outer = box.getBoundingClientRect()
			// What is seen, not the rows of the grid: stretched, they still touch each other.
			const [icon, title, description, action] = ['svg', '.ui-empty-title', '.ui-empty-title + p', '.ui-empty-actions > *'].map((part) => empty.querySelector(part).getBoundingClientRect())
			return {
				above: Math.round(icon.top - outer.top),
				below: Math.round(outer.bottom - action.bottom),
				between: [title.top - icon.bottom, description.top - title.bottom, action.top - description.bottom].map(Math.round),
			}
		})

		assert.deepEqual(space.between, [12, 4, 12])
		assert.ok(Math.abs(space.above - space.below) <= 1, `${space.above}px above and ${space.below}px below`)
	})

	test('a title without spaces does not go out of it', async () => {
		const { page } = await open(context, '/empty')

		const outside = await page.evaluate(() => {
			const title = document.querySelector('main .ui-empty-title')
			title.textContent = '3a49949cd539a3cebf138cbaafd3e36e3a49949cd539a3cebf138cbaafd3e36e.jpg'
			const empty = title.closest('.ui-empty')
			return Math.round(title.getBoundingClientRect().right - empty.getBoundingClientRect().right)
		})

		assert.ok(outside <= 0, `${outside}px outside`)
	})
})

test('what an item has at its end is in the middle of the row, and under the text on a phone', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/item')
	const measure = () =>
		page.locator('.ui-item', { hasText: 'Tres productos tienen menos existencias' }).evaluate((item) => {
			const [row, text, meta, actions] = [item, ...['.ui-item-text', '.ui-item-meta', '.ui-item-actions'].map((part) => item.querySelector(part))].map((element) => element.getBoundingClientRect())
			const middle = ({ bottom, top }) => (top + bottom) / 2
			return { actionsOff: Math.abs(middle(actions) - middle(row)), isMetaUnder: meta.top >= text.bottom, metaOff: Math.abs(middle(meta) - middle(row)) }
		})

	const wide = await measure()
	assert.ok(wide.metaOff <= 1 && wide.actionsOff <= 1, JSON.stringify(wide))

	await page.setViewportSize({ height: 800, width: 375 })
	const narrow = await measure()
	assert.ok(narrow.isMetaUnder && narrow.actionsOff <= 1, JSON.stringify(narrow))

	assert.deepEqual(problems, [])
	await context.close()
})

test('a button with a text can have a longer name', async () => {
	const context = await browser.newContext()
	const { page, problems } = await open(context, '/button')

	assert.equal((await page.getByRole('link', { exact: true, name: 'Ver los ejemplos de UICard' }).innerText()).trim(), 'Ver')
	assert.deepEqual(problems, [])
	await context.close()
})

test('tabs over a line start where their content does, stay in one row and keep the chosen one in sight', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })
	const { page, problems } = await open(context, '/tabs')
	const list = page.getByRole('tablist', { name: 'Ajustes del proyecto con una línea' })
	const measure = () =>
		list.evaluate((row) => {
			const tabs = [...row.children]
			const chosen = row.querySelector('[aria-selected="true"]')
			const [place, seen] = [chosen, row].map((element) => element.getBoundingClientRect())
			const text = document.createRange()
			text.selectNodeContents(tabs[0])
			return {
				chosen: chosen.textContent.trim(),
				isInSight: place.left >= seen.left - 1 && place.right <= seen.right + 1,
				rows: new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top))).size,
				startsOff: Math.abs(Math.round(text.getBoundingClientRect().left + row.scrollLeft - row.parentElement.getBoundingClientRect().left)),
			}
		})
	await list.scrollIntoViewIfNeeded()

	assert.deepEqual(await measure(), { chosen: 'Copias de seguridad', isInSight: true, rows: 1, startsOff: 0 })

	await list.getByRole('tab', { selected: true }).focus()
	await page.keyboard.press('Home')
	assert.deepEqual(await measure(), { chosen: 'Resumen', isInSight: true, rows: 1, startsOff: 0 })

	const next = list.getByRole('tab', { name: 'Actividad' })
	await next.click()
	assert.deepEqual(
		await next.evaluate((tab) => {
			const { backgroundColor, borderTopColor, outlineStyle } = getComputedStyle(tab)
			return { backgroundColor, borderTopColor, outlineStyle }
		}),
		{ backgroundColor: 'rgba(0, 0, 0, 0)', borderTopColor: 'rgba(0, 0, 0, 0)', outlineStyle: 'none' },
	)

	assert.deepEqual(problems, [])
	await context.close()
})

test('the options of a segmented control that do not fit stay in one row, with the chosen one in sight', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })
	const { page, problems } = await open(context, '/segmented-control')
	const measure = (group) =>
		group.evaluate((row) => {
			const options = [...row.children]
			const [place, seen] = [row.querySelector(':scope > :has(> :checked)'), row].map((element) => element.getBoundingClientRect())
			return {
				isInSight: place.left >= seen.left - 1 && place.right <= seen.right + 1,
				isScrolled: row.scrollWidth > row.clientWidth,
				rows: new Set(options.map((option) => Math.round(option.getBoundingClientRect().top))).size,
			}
		})

	for (const [name, steps, last] of [
		['Estado', 4, 'Archivadas'],
		['Categoría', 7, 'Para llevar'],
	]) {
		const group = page.getByRole('radiogroup', { exact: true, name })
		await group.scrollIntoViewIfNeeded()
		assert.deepEqual(await measure(group), { isInSight: true, isScrolled: true, rows: 1 }, name)

		await group.getByRole('radio', { checked: true }).focus()
		for (let step = 0; step < steps; step++) await page.keyboard.press('ArrowRight')
		assert.deepEqual(await measure(group), { isInSight: true, isScrolled: true, rows: 1 }, `${name}, with the keyboard`)
		assert.ok(await group.getByRole('radio', { name: last }).isChecked(), `the arrows go to ${last}`)
	}
	assert.deepEqual(problems, [])
	await context.close()
})

test('the brand reaches what is chosen, also with the pointer over it, and not what already has a color or a line', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1280 } })
	const { page, problems } = await open(context, '/brand')
	const part = page.locator('.brand-chosen')
	/** The color of the app, as the browser writes it, and what is painted: by the element, or by the marker that slides under it. */
	const read = (locator) =>
		locator.evaluate((element) => {
			const probe = document.createElement('i')
			probe.style.backgroundColor = 'var(--color-selected)'
			element.closest('.brand-chosen').append(probe)
			const [chosen, own] = [probe, element].map((one) => getComputedStyle(one).backgroundColor)
			probe.remove()
			const marker = element.closest('[data-marker]')
			return [chosen === own, marker !== null && getComputedStyle(marker, '::before').backgroundColor === chosen]
		})
	const isBranded = async (locator) => (await read(locator)).some(Boolean)

	const segment = (name) =>
		part
			.getByRole('radiogroup', { exact: true, name })
			.locator('label')
			.filter({ has: page.getByRole('radio', { checked: true }) })
	const current = part.getByRole('link', { name: 'Color de marca' })
	const pressed = part.getByRole('button', { name: 'Fijado' })
	assert.ok(await isBranded(current), 'the page of a menu')
	assert.ok(await isBranded(pressed), 'a pressed button')
	assert.ok(await isBranded(segment('Vista del tablero')), 'a segment')
	assert.ok(!(await isBranded(segment('Vista, con línea'))), 'one over a line')

	await pressed.hover()
	assert.ok(await isBranded(pressed), 'with the pointer over it')
	await pressed.click()
	await page.mouse.move(0, 0)
	assert.ok(!(await isBranded(pressed)), 'no longer pressed')

	assert.deepEqual(problems, [])
	await context.close()
})

test('what DESIGN.md says to write for the brand is that of each part of the page, and its text is on it also when it cannot be used', async () => {
	const [, recipe = ''] = /```css\n(:root,[^`]+)```/.exec(readFileSync('DESIGN.md', 'utf8')) ?? []
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1280 } })
	const { page, problems } = await open(context, '/segmented-control')
	await page.addStyleTag({ content: `:root { --color-primary: #3d63dd }\n${recipe}` })
	const [ofPage, ofPart, sameAsPage] = await page.evaluate(() =>
		['', '#c2410c', '#3d63dd'].map((brand) => {
			const [part, probe] = [document.createElement('div'), document.createElement('i')]
			if (brand) part.dataset.brand = ''
			part.style.setProperty(brand ? '--color-primary' : '--none', brand)
			probe.style.backgroundColor = 'var(--color-selected)'
			part.append(probe)
			document.body.append(part)
			const { backgroundColor } = getComputedStyle(probe)
			part.remove()
			return backgroundColor
		}),
	)
	assert.equal(ofPage, sameAsPage)
	assert.notEqual(ofPart, ofPage)

	await page.addStyleTag({ content: ':root { --color-selected: rgb(0, 0, 255); --color-on-selected: rgb(255, 255, 255) }' })
	const chosen = await page.locator('[data-marker]:not([data-marker="line"]) > label:has(> :checked:disabled)').evaluateAll((labels) => labels.map((label) => getComputedStyle(label).color))
	assert.ok(chosen.length > 0)
	assert.deepEqual([...new Set(chosen)], ['rgb(255, 255, 255)'])

	assert.deepEqual(problems, [])
	await context.close()
})

test('the line of the focus is seen around an inverted card that is pressed whole', async () => {
	const context = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce', viewport: { height: 900, width: 1280 } })
	const { page, problems } = await open(context, '/stat')
	const card = page.locator('.ui-card[data-pressable][data-variant="inverted"]').first()
	await card.locator('[data-stretched]').focus()
	const [line, inside] = await card.evaluate((element) => [getComputedStyle(element).outlineColor, getComputedStyle(element).backgroundColor])
	const light = (color) =>
		Math.max(
			...color
				.match(/[\d.]+/g)
				.slice(0, 3)
				.map(Number),
		)

	assert.ok(light(line) < 100 && light(inside) < 100, `the line is ${line}, around ${inside}`)
	assert.deepEqual(problems, [])
	await context.close()
})

test('with a color for what floats, a dialog, its fields and a popover take it, and without it they stay as they were', async () => {
	await using context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/modal')
	await page.getByRole('button', { name: 'Buscar un cliente' }).click()
	const dialog = page.getByRole('dialog', { name: 'Cliente' })
	const colors = () => dialog.evaluate((element) => [element.querySelector('.ui-card'), element.querySelector('.ui-input')].map((part) => getComputedStyle(part).backgroundColor))

	const before = await colors()
	await page.addStyleTag({ content: ':root { --color-overlay: rgb(0, 0, 255) } * { transition: none !important }' })

	assert.deepEqual(before, ['rgb(250, 250, 250)', 'rgb(250, 250, 250)'])
	assert.deepEqual(await colors(), ['rgb(0, 0, 255)', 'rgb(0, 0, 255)'])
	assert.deepEqual(problems, [])
})

test('what goes from side to side: an accordion without room at its sides, and a band in a card', async () => {
	await using context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/accordion')
	const item = page.locator('.lab-flush')
	await item.locator('summary').click()

	const [title, field, section] = await Promise.all([item.locator('.ui-accordion-title'), item.locator('.ui-input'), page.locator('#sin-aire-a-los-lados')].map((part) => part.boundingBox()))
	assert.deepEqual([title.x - section.x, field.x - section.x, field.width - section.width], [0, 0, 0])
	const chevron = await item.locator('.ui-button-end').boundingBox()
	assert.ok(chevron.x + chevron.width <= section.x + section.width, 'the icon goes out of it')

	const cards = await open(context, '/card')
	const band = await cards.page.locator('.lab-band').evaluate((element) => {
		const [own, card] = [element, element.closest('.ui-card')].map((part) => part.getBoundingClientRect())
		// The line of the card is on both sides.
		return [own.left - card.left, card.right - own.right]
	})
	assert.deepEqual(band, [1, 1])
	assert.deepEqual([...problems, ...cards.problems], [])
})

test('the spaces of an app reach every piece in that part of the page', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1280 } })
	const { page, problems } = await open(context, '/page')
	const heights = await page.locator('#con-su-ritmo .lab-grid .ui-card').evaluateAll((cards) => cards.map((card) => [getComputedStyle(card.querySelector('.ui-card-header')).paddingInlineStart, getComputedStyle(card.querySelector('.ui-card-footer')).columnGap]))

	assert.deepEqual(heights, [
		['20px', '8px'],
		['12px', '4px'],
	])
	assert.deepEqual(problems, [])
	await context.close()
})

/** In how many rows the segments of a group are, and whether all of them are in sight. */
const rowsOf = (group) =>
	group.evaluate((box) => {
		const segments = [...box.querySelectorAll('.ui-segment')].map((segment) => segment.getBoundingClientRect())
		const { left, right } = box.getBoundingClientRect()
		return { inSight: segments.every((segment) => segment.left >= left && segment.right <= right), options: segments.length, rows: new Set(segments.map(({ top }) => Math.round(top))).size }
	})

for (const [device, viewport] of Object.entries({ desktop: { height: 900, width: 1440 }, phone: { height: 800, width: 390 } })) {
	test(`without JavaScript, on a ${device}, the options of a segmented control wrap, or turn into a column where they do not fit`, async () => {
		await using context = await browser.newContext({ javaScriptEnabled: false, viewport })
		const page = await context.newPage()
		await page.goto(`${origin}/segmented-control`)

		const sizes = await rowsOf(page.getByRole('radiogroup', { name: 'Talla' }))
		assert.ok(sizes.inSight && sizes.rows > 1 && sizes.rows < sizes.options, `sizes: ${JSON.stringify(sizes)}`)

		const wide = await rowsOf(page.getByRole('radiogroup', { exact: true, name: 'Forma de entrega' }))
		assert.deepEqual(wide, { inSight: true, options: 5, rows: device === 'desktop' ? 1 : 5 })

		const narrow = await rowsOf(page.getByRole('radiogroup', { name: 'Forma de entrega, donde no caben' }))
		assert.deepEqual(narrow, { inSight: true, options: 5, rows: 5 })
	})
}

test('in a segmented control that is a column or has several rows, the arrows choose and the marker goes with them', async () => {
	await using context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 390 } })
	const { page, problems } = await open(context, '/segmented-control')

	for (const name of ['Talla', 'Forma de entrega']) {
		const group = page.getByRole('radiogroup', { exact: true, name })
		await group.locator('input:checked').focus()
		for (const key of ['ArrowDown', 'ArrowRight']) await page.keyboard.press(key)

		const { chosen, marker } = await group.evaluate((box) => {
			const segment = box.querySelector(':checked').parentElement
			const { left, top, width } = getComputedStyle(box, '::before')
			const around = box.getBoundingClientRect()
			const { x, y } = segment.getBoundingClientRect()
			const { borderLeftWidth, borderTopWidth } = getComputedStyle(box)
			return {
				chosen: [...box.querySelectorAll('input')].indexOf(box.querySelector(':checked')),
				marker: [parseFloat(left) + parseFloat(borderLeftWidth) + around.x - x, parseFloat(top) + parseFloat(borderTopWidth) + around.y - y, parseFloat(width) - segment.getBoundingClientRect().width].map((difference) => Math.round(Math.abs(difference))),
			}
		})
		assert.equal(chosen, name === 'Talla' ? 5 : 2, name)
		assert.deepEqual(marker, [0, 0, 0], `${name}: the marker is not on the chosen one`)
	}
	assert.deepEqual(problems, [])
})

test('a segmented control fills its width in a column, with the counts at the end, and with block, in equal parts', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })
	const { page, problems } = await open(context, '/segmented-control')
	const edges = (group, inside = '') =>
		group.evaluate((row, selector) => {
			const box = row.getBoundingClientRect()
			return [...row.children].map((option) => {
				const place = (selector ? option.querySelector(selector) : option).getBoundingClientRect()
				return { toEnd: Math.round(box.right - place.right), width: Math.round(place.width) }
			})
		}, inside)

	const column = page.getByRole('radiogroup', { exact: true, name: 'Carta' })
	assert.equal(new Set((await edges(column)).map(({ width }) => width)).size, 1, 'the options are as wide as the widest')
	assert.equal(new Set((await edges(column, '.ui-badge')).map(({ toEnd }) => toEnd)).size, 1, 'the counts end in the same place')

	const parts = await edges(page.getByRole('radiogroup', { exact: true, name: 'Pedidos' }))
	assert.ok(Math.max(...parts.map(({ width }) => width)) - Math.min(...parts.map(({ width }) => width)) <= 1, JSON.stringify(parts))
	assert.deepEqual(problems, [])
	await context.close()
})

test('the tabs that are pages are as dim as the others when they are not the chosen one', async () => {
	const context = await browser.newContext()
	const { page, problems } = await open(context, '/nav-tabs')
	const colorOf = (name) =>
		page
			.getByRole('navigation', { exact: true, name: 'Muchas pestañas' })
			.getByRole('link', { name })
			.evaluate((link) => getComputedStyle(link).color)
	const muted = await page.evaluate(() => {
		const sample = document.body.appendChild(document.createElement('i'))
		sample.style.color = 'var(--color-text-muted)'
		return getComputedStyle(sample).color
	})

	assert.equal(await colorOf('Paginación'), muted)
	assert.notEqual(await colorOf('Pestañas'), muted)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a part of the page with a color of its own changes with the theme, with what is in it', async () => {
	const context = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/surface')
	const surface = page.locator('.ui-surface').first()
	/** From 0 to 255: painted, since each engine writes a color in its own way. */
	const lightness = (locator) =>
		locator.evaluate((element) => {
			const paint = document.createElement('canvas').getContext('2d')
			paint.fillStyle = getComputedStyle(element).backgroundColor
			paint.fillRect(0, 0, 1, 1)
			const [red, green, blue] = paint.getImageData(0, 0, 1, 1).data
			return (red + green + blue) / 3
		})
	const parts = [surface, surface.locator('.ui-card').first()]

	for (const part of parts) assert.ok((await lightness(part)) > 180)
	await page.emulateMedia({ colorScheme: 'dark' })
	// Firefox says that the theme is the dark one a moment before its colors change.
	const limit = Date.now() + 5000
	for (const part of parts) {
		while ((await lightness(part)) >= 75 && Date.now() < limit) await page.waitForTimeout(20)
		assert.ok((await lightness(part)) < 75)
	}
	assert.deepEqual(problems, [])
	await context.close()
})

test('a part of the page with a color that is almost a gray keeps its hue in both themes', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/surface')
	const surface = page.locator('.ui-surface').first()

	// Creams and browns: with so little color, a browser can say that they have no hue, and what comes from them is then pink.
	for (const color of ['#f3ece1', '#f0e8e0', '#1d1714'])
		for (const scheme of ['light', 'dark']) {
			const [red, green, blue] = await surface.evaluate(
				(element, { color, scheme }) => {
					element.style.setProperty('--color-surface', color)
					element.style.colorScheme = scheme
					const paint = document.createElement('canvas').getContext('2d')
					paint.fillStyle = getComputedStyle(element).backgroundColor
					paint.fillRect(0, 0, 1, 1)
					return [...paint.getImageData(0, 0, 1, 1).data]
				},
				{ color, scheme },
			)
			assert.ok(red > green && green > blue, `${color} in ${scheme}: ${red}, ${green}, ${blue}`)
		}

	assert.deepEqual(problems, [])
	await context.close()
})

test('the other theme opens over all the page, also over what the app captures apart', async () => {
	const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/theme')
	// A background and a content with a name of their own, as for a change of page, and the change stopped halfway.
	await page.addStyleTag({
		content: `
			html { view-transition-name: none; }
			body::before { position: fixed; inset: 0; z-index: -1; background: light-dark(#ffe4c4, #402010); content: ''; view-transition-name: background; }
			main { view-transition-name: content; }
			::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-play-state: paused !important; }
		`,
	})

	await page.locator('#boton-de-tema').getByRole('button').click()
	const moving = await page.waitForFunction(() => {
		const animations = document.getAnimations().filter(({ effect }) => effect.pseudoElement?.startsWith('::view-transition'))
		return animations.length > 0 && animations.map(({ animationName, effect }) => `${effect.pseudoElement} ${animationName}`)
	})
	const names = await moving.jsonValue()

	assert.ok(names.includes('::view-transition-new(root) ui-theme-open'), names.join(', '))
	assert.deepEqual(
		names.filter((name) => !name.includes('(root)')),
		[],
	)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a row of a table with something stretched is pressed whole, and what is pressed by itself is over it', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/table')
	const table = page.getByRole('table', { name: 'Proyectos que se abren' })
	const rowOf = (name) => table.getByRole('row').filter({ hasText: name })
	await table.scrollIntoViewIfNeeded()
	await table.evaluate((element) => {
		element.dataset.opened = '0'
		element.addEventListener('click', ({ target }) => target.closest('[data-stretched]') && (element.dataset.opened = String(Number(element.dataset.opened) + 1)))
	})
	const opened = () => table.evaluate((element) => Number(element.dataset.opened))
	/** At the end of each cell that is not of controls, away from any text. */
	const pressCells = async (row) => {
		const cells = await row.locator(':is(th, td):not(.ui-table-side)').all()
		// The last column would be under the one of the actions, which stays.
		await table.evaluate((element) => (element.parentElement.scrollLeft = element.offsetWidth))
		for (const cell of cells) {
			const { height, width, x, y } = await cell.boundingBox()
			await page.mouse.click(x + width - 3, y + height / 2)
		}
		return cells.length
	}

	const pressed = await pressCells(rowOf('Tienda'))
	assert.equal(pressed, 5)
	assert.equal(await opened(), pressed)

	const checkbox = rowOf('Tienda').getByRole('checkbox')
	await checkbox.click()
	await rowOf('Tienda').getByRole('button', { name: 'Editar Tienda' }).click()
	assert.equal(await checkbox.isChecked(), true)
	await pressCells(rowOf('Blog'))
	assert.equal(await opened(), pressed, 'neither the controls of the row nor a row without it open anything')

	assert.deepEqual(problems, [])
	await context.close()
})

describe('a table', () => {
	const openTable = async (options, name) => {
		const context = await browser.newContext({ reducedMotion: 'reduce', ...options })
		const { page, problems } = await open(context, '/table')
		const region = page.getByRole('region', { exact: true, name })
		await region.scrollIntoViewIfNeeded()
		return { context, page, problems, region }
	}

	test('on a phone, the name of a row and its actions stay in sight, and it is still pressed whole', async () => {
		const { context, page, problems, region } = await openTable({ viewport: { height: 800, width: 375 } }, 'Proyectos que se abren')
		const row = region.getByRole('row').filter({ hasText: 'Tienda' })
		await region.evaluate((element) => {
			element.dataset.opened = '0'
			element.addEventListener('click', ({ target }) => target.closest('[data-stretched]') && (element.dataset.opened = String(Number(element.dataset.opened) + 1)))
		})

		for (const scrolled of [0, 200, 9999]) {
			await region.evaluate((element, left) => (element.scrollLeft = left), scrolled)
			const box = await region.boundingBox()
			const name = await row.getByRole('rowheader').boundingBox()
			const edit = await row.getByRole('button', { name: 'Editar Tienda' }).boundingBox()
			assert.ok(name.x >= box.x - 1 && name.x + name.width < edit.x, `the name goes from ${name.x} to ${name.x + name.width}`)
			assert.ok(edit.x + edit.width <= box.x + box.width + 1, `the button ends at ${edit.x + edit.width}`)
			// Between them, over a column that scrolls.
			await page.mouse.click((name.x + name.width + edit.x) / 2, name.y + name.height / 2)
		}
		assert.equal(await region.evaluate((element) => element.dataset.opened), '3')
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'the page is wider than the screen')

		await row.getByRole('button', { name: 'Editar Tienda' }).click()
		assert.equal(await region.evaluate((element) => element.dataset.opened), '3', 'its own button does not open it')
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('a column can be narrower on a phone, and what is at the end of the rows can have its title', async () => {
		for (const [width, expected] of [
			[375, '160px'],
			[1440, '320px'],
		]) {
			const { context, problems, region } = await openTable({ viewport: { height: 800, width } }, 'Permisos')
			const header = region.getByRole('columnheader', { name: 'Permiso' })

			assert.equal(await header.evaluate((cell) => getComputedStyle(cell).minWidth), expected)
			assert.ok(await region.getByRole('columnheader', { name: 'Activo' }).isVisible())
			assert.deepEqual(problems, [])
			await context.close()
		}
	})

	test('Shift chooses or takes away all the rows from the last one that was pressed, without those that cannot be chosen', async () => {
		const { context, page, problems } = await openTable({ viewport: { height: 900, width: 1440 } }, 'Facturas por páginas')
		const table = page.locator('#elegir-filas').getByRole('table').first()
		const chosen = () => table.locator('tbody tr[data-selected] th').allTextContents()
		const boxOf = (name) => table.getByRole('row').filter({ hasText: name }).getByRole('checkbox')

		await boxOf('Panel de control').click()
		await boxOf('Aplicación 2').click({ modifiers: ['Shift'] })
		assert.deepEqual(await chosen(), ['Tienda', 'Panel de control', 'Aplicación 10', 'Aplicación 2'])

		await boxOf('Tienda').focus()
		await page.keyboard.press('Shift+Space')
		assert.deepEqual(await chosen(), [], 'the finished one is between them, and is not chosen')
		assert.equal(await page.evaluate(() => String(window.getSelection())), '')

		assert.deepEqual(problems, [])
		await context.close()
	})

	test('the headers of one that fits stay under the bar of the page, and only what scrolls takes the focus', async () => {
		const { context, page, problems, region } = await openTable({ viewport: { height: 500, width: 1440 } }, 'Facturas por páginas')
		await region.evaluate((element) => window.scrollBy({ behavior: 'instant', top: element.getBoundingClientRect().top + 100 }))
		const header = await region.getByRole('columnheader').first().boundingBox()
		const bar = await page.locator('.ui-navbar').boundingBox()
		assert.ok(Math.abs(header.y - bar.y - bar.height) < 1, `the header is at ${header.y}, and the bar ends at ${bar.y + bar.height}`)

		const wrong = await page.locator('.ui-table-scroll').evaluateAll((boxes) => boxes.filter((box) => box.checkVisibility() && (box.tabIndex === 0) !== (box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight)).map((box) => box.ariaLabel))
		assert.deepEqual(wrong, [])
		assert.deepEqual(problems, [])
		await context.close()
	})
})

test('the ring of what is filled with the brand is told from it, also with the focus', async () => {
	const context = await browser.newContext()
	const { page } = await open(context, '/brand')
	const card = page.locator('[data-brand]').first()

	const button = card.locator('.ui-button[aria-busy="true"]')
	await button.focus()
	const { gap, outline, ring } = await button.evaluate((element) => {
		const { borderTopWidth, outlineOffset } = getComputedStyle(element)
		const { paddingTop, top } = getComputedStyle(element, '::before')
		const ring = Number.parseFloat(paddingTop)
		return { gap: -Number.parseFloat(top) - Number.parseFloat(borderTopWidth) - ring, outline: Number.parseFloat(outlineOffset), ring }
	})
	assert.ok(gap >= 2, `the ring is ${gap}px away`)
	assert.ok(outline >= gap + ring, 'the line of the focus goes over the ring')

	const [painted, text] = await card.locator('.ui-badge > .ui-spinner').evaluate((spinner) => [getComputedStyle(spinner, '::before').backgroundImage, getComputedStyle(spinner.parentElement).color])
	// Some engines give the word, and others the color that it is.
	assert.ok(/currentcolor/i.test(painted) || painted.includes(text), `the ring on the badge is ${painted}, and its text ${text}`)
	await context.close()
})

test('a dialog starts in what it has inside, and not in what closes it', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/modal')
	const focused = () => page.evaluate(() => document.activeElement.closest('label')?.innerText || document.activeElement.labels?.[0]?.innerText || document.activeElement.innerText)
	const cases = [
		['Cobrar', 'Recibido'],
		['Archivar', 'Archivar'],
	]

	for (const [opener, expected] of cases) {
		await page.getByRole('button', { exact: true, name: opener }).first().click()
		await page.waitForFunction(() => document.activeElement.closest('dialog[open]') && !document.activeElement.closest('.ui-card-close'))
		assert.equal((await focused()).trim(), expected, opener)
		await pressEscape(page)
		await noDialogs(page)
	}
	assert.deepEqual(problems, [])
	await context.close()
})

test('a dialog with closeOnBackdrop off is not closed by pressing outside, and is with Escape', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/modal')
	const dialog = page.getByRole('dialog', { name: 'Cobrar el pedido' })

	await page.getByRole('button', { exact: true, name: 'Cobrar' }).first().click()
	await dialog.waitFor()
	await page.mouse.click(5, 5)
	await page.waitForTimeout(300)
	assert.ok(await dialog.isVisible())

	await pressEscape(page)
	await noDialogs(page)
	await context.close()
})

test('a dialog with closable off is only closed by its buttons', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/modal')
	const dialog = page.getByRole('dialog', { name: '¿Ha salido el recibo?' })

	await page.getByRole('button', { exact: true, name: 'Imprimir' }).click()
	await dialog.waitFor()
	assert.equal(await dialog.getByRole('button', { name: 'Cerrar' }).count(), 0)
	assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Sí, ha salido')

	// Twice: the browser lets the first one be stopped, and not always the second.
	await pressEscape(page)
	await pressEscape(page)
	await page.mouse.click(5, 5)
	await page.waitForTimeout(300)
	assert.ok(await dialog.isVisible())

	await dialog.getByRole('button', { name: 'Sí, ha salido' }).click()
	await noDialogs(page)
	assert.deepEqual(problems, [])
	await context.close()
})

test('a dialog with closeOnSubmit off stays with what was saved, and closes without asking', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/modal')
	const dialog = page.getByRole('dialog', { name: 'Nueva clave' })
	const name = dialog.getByRole('textbox', { name: 'Nombre' })

	await page.getByRole('button', { exact: true, name: 'Nueva clave' }).click()
	await name.fill('Servidor')
	await dialog.getByRole('button', { name: 'Crear' }).click()
	await dialog.getByText('Clave creada').waitFor()

	await pressEscape(page)
	await noDialogs(page)
	await page.getByRole('button', { exact: true, name: 'Nueva clave' }).click()
	assert.equal(await name.inputValue(), '', 'it is empty the next time')
	assert.equal(await dialog.getByText('Clave creada').count(), 0)
	assert.deepEqual(problems, [])
	await context.close()
})

describe('Escape with a dialog over another', () => {
	const viewport = { height: 900, width: 1440 }

	/** With its button of the page, or with the one that is in the dialog `from`. */
	const show = async (page, id, from) => {
		const button = `[commandfor="${id}"][command="show-modal"]`
		await (from ? page.locator(`#${from} > .ui-card`).locator(button) : page.locator(`${button}:visible`).first()).click()
		await page.locator(`#${id}[open]`).waitFor()
	}

	/** Those that are still there: not closed, nor on their way out. One can be written inside another. */
	const staying = (page) => page.evaluate(() => [...document.querySelectorAll('dialog[open] .ui-card-title')].filter((title) => title.closest('dialog').matches('[open]:not([data-leaving])')).map((title) => title.textContent.trim()))

	/**
	 * They take their time going out, so that the next key comes while they do. Their way in ends first: the browser takes
	 * less to undo one that is half done.
	 */
	const goOutSlowly = (page) =>
		page.evaluate(() => {
			for (const dialog of document.querySelectorAll('dialog')) {
				for (const animation of dialog.getAnimations()) animation.finish()
				dialog.style.setProperty('--_duration', '3s')
			}
		})

	/** A button in one dialog that opens another of the page. */
	const addOpener = (page, from, to) =>
		page.locator(`#${from} > .ui-card`).evaluate((card, id) => {
			const button = document.createElement('button')
			button.setAttribute('command', 'show-modal')
			button.setAttribute('commandfor', id)
			button.textContent = 'Otro'
			card.append(button)
		}, to)

	// The last one of each is opened from a button that only the test has, to put a drawer over a modal.
	const stacks = [
		['a modal over a modal', '/modal', 'reduce', ['first', 'second']],
		['a drawer over a modal over a drawer', '/drawer', 'no-preference', ['project', 'archive-project', 'menu']],
	]

	for (const [what, route, reducedMotion, ids] of stacks) {
		test(`each one closes a dialog, also while the one above goes out: ${what}`, async () => {
			const context = await browser.newContext({ reducedMotion, viewport })
			const { page, problems } = await open(context, route)
			const opener = page.locator(`[commandfor="${ids[0]}"][command="show-modal"]:visible`)
			await show(page, ids[0])
			await show(page, ids[1], ids[0])
			if (ids[2]) {
				await addOpener(page, ids[1], ids[2])
				await show(page, ids[2], ids[1])
			}
			await goOutSlowly(page)
			// The first would be done before the others: it has to wait for them, or the focus does not go back.
			await page.locator(`#${ids[0]}`).evaluate((dialog) => dialog.style.setProperty('--_duration', '1s'))
			// Written down in the page as it happens: asking between two keys counts as an action of the user, and then the browser lets `cancel` stop the second.
			await page.evaluate(() => {
				window.happened = []
				window.addEventListener('keydown', ({ key }) => window.happened.push(key), true)
				const observer = new MutationObserver((changes) => window.happened.push(...changes.filter(({ target }) => 'leaving' in target.dataset).map(({ target }) => target.id)))
				observer.observe(document.body, { attributeFilter: ['data-leaving'], subtree: true })
			})

			for (let times = 0; times < ids.length; times++) await pressEscape(page)
			await noDialogs(page)

			assert.deepEqual(
				await page.evaluate(() => window.happened),
				ids.toReversed().flatMap((id) => ['Escape', id]),
			)
			assert.ok(await opener.evaluate((button) => button === document.activeElement), 'the focus goes back to the first button')
			assert.deepEqual(problems, [])
			await context.close()
		})
	}

	// The browser does not let anybody stop the second in a row, and would close it at once.
	for (const [where, isInPopover] of [
		['in the page', false],
		['in something open', true],
	]) {
		test(`the second one also lets the dialog go out, with the first already closed: ${where}`, async () => {
			const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
			const { page, problems } = await open(context, '/modal')
			if (isInPopover) {
				await page.evaluate(() => {
					const popover = document.body.appendChild(document.createElement('div'))
					popover.popover = 'auto'
					popover.append(document.querySelector('[commandfor="first"][command="show-modal"]').cloneNode(true), document.getElementById('first'))
					popover.showPopover()
				})
				await page.locator(':popover-open > [commandfor="first"]').click()
				await page.locator('#first[open]').waitFor()
			} else await show(page, 'first')
			await show(page, 'second', 'first')
			await goOutSlowly(page)
			await page.locator('#second').evaluate((dialog) => dialog.style.setProperty('--_duration', '1ms'))

			await pressEscape(page)
			// Not asking the page if it has closed: that would count as an action of the user, and the browser would let the next one be stopped.
			await page.waitForTimeout(600)
			await pressEscape(page)

			assert.equal(await page.locator('#second').evaluate((dialog) => dialog.open), false)
			assert.ok(await page.locator('#first').evaluate((dialog) => dialog.matches('[open][data-leaving]')), 'it is still in sight, on its way out')
			assert.deepEqual(problems, [])
			await context.close()
		})
	}

	// What is open, where it is, and how to know that it is.
	const inShadow = (html) => `<div><template shadowrootmode="open"><div><template shadowrootmode="open">${html}</template></div></template></div>`
	const lists = [
		['a popover without a value', '<div popover>Lista</div>', 'dialog', ':popover-open'],
		['a hint', '<div popover="hint">Lista</div>', 'dialog', ':popover-open'],
		['a popover of the page', '<div popover="auto">Lista</div>', 'page', ':popover-open'],
		['a popover inside a web component', inShadow('<div popover>Lista</div>'), 'dialog', ':popover-open'],
		['a select that draws its own list', '<style>#list, #list::picker(select) { appearance: base-select }</style><select id="list"><option>Uno</option></select>', 'dialog', ':open'],
	]

	for (const [what, html, where, isOpen] of lists) {
		test(`it closes what is open before a dialog with changes: ${what}`, async (t) => {
			const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
			const { page, problems } = await open(context, '/modal')
			if (what.includes('select') && !(await page.evaluate(() => CSS.supports('appearance', 'base-select')))) {
				await context.close()
				return t.skip('this browser does not draw it in the page')
			}
			await page.getByRole('button', { exact: true, name: 'Nueva clave' }).click()
			const dialog = page.getByRole('dialog', { name: 'Nueva clave' })
			await dialog.getByRole('textbox', { name: 'Nombre' }).fill('Servidor')
			const list = await page.evaluateHandle(
				([html, where]) => {
					const parent = where === 'page' ? document.body : document.querySelector('dialog[open] .ui-card-body')
					// As `insertAdjacentHTML`, but it also makes the shadow roots.
					const added = document.createElement('div')
					added.setHTMLUnsafe(html)
					parent.append(...added.childNodes)
					let element = parent.lastElementChild
					while (element.shadowRoot) element = element.shadowRoot.lastElementChild
					return element
				},
				[html, where],
			)
			if (html.includes('<select')) await list.click()
			else await list.evaluate((element) => element.showPopover())
			assert.ok(await list.evaluate((element, selector) => element.matches(selector), isOpen))

			await pressEscape(page)

			assert.equal(await list.evaluate((element, selector) => element.matches(selector), isOpen), false)
			assert.deepEqual(await staying(page), ['Nueva clave'], 'it does not ask yet')
			await pressEscape(page)
			await page.getByRole('dialog', { name: 'Descartar' }).waitFor()
			assert.deepEqual(problems, [])
			await context.close()
		})
	}

	// The app can keep it open, such as while it charges. `apply` runs in the page, with the dialog already open.
	const locks = [
		['closedby', (dialog) => dialog.setAttribute('closedby', 'none')],
		['its cancel', (dialog) => dialog.addEventListener('cancel', (event) => (event.preventDefault(), event.stopImmediatePropagation()), true)],
		['a key of the page', () => window.addEventListener('keydown', (event) => event.key === 'Escape' && event.preventDefault())],
	]

	for (const [what, apply] of locks) {
		for (const isChanged of [false, true]) {
			test(`it stays open if the app stops it with ${what}, ${isChanged ? 'with' : 'without'} changes`, async () => {
				const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
				const { page, problems } = await open(context, '/modal')
				await show(page, 'key')
				if (isChanged) await page.locator('#key input').first().fill('Servidor')
				await page.locator('#key').evaluate(apply)

				for (let times = 0; times < 3; times++) await pressEscape(page)

				assert.deepEqual(await staying(page), ['Nueva clave'])
				assert.deepEqual(problems, [])
				await context.close()
			})
		}
	}

	test('it asks each time, in a popover that another one opened', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await page.evaluate(() => {
			const [outer, inner] = ['outer', 'inner'].map((id) => Object.assign(document.createElement('div'), { id, popover: 'auto' }))
			outer.innerHTML = '<button popovertarget="inner">Otro</button>'
			inner.append(document.querySelector('[commandfor="key"][command="show-modal"]').cloneNode(true), document.getElementById('key'))
			document.body.append(outer, inner)
			outer.showPopover()
		})
		await page.locator('#outer > button').click()
		await page.locator('#inner > [commandfor="key"]').click()
		await page.locator('#key input').first().fill('Servidor')

		// It asks, goes back to it and asks again. Without looking at the page in between, that would count as an action of the user.
		for (let times = 0; times < 3; times++) {
			await pressEscape(page)
			await page.waitForTimeout(300)
		}

		assert.deepEqual(await staying(page), ['Nueva clave', '¿Descartar los cambios?'])
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('two in a row close the two dialogs of the app that are over it, also written before it', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await show(page, 'first')
		// One at a time: two that open at once also close at once.
		for (const id of ['lower', 'upper']) {
			await page.evaluate((id) => {
				const own = Object.assign(document.createElement('dialog'), { id })
				document.body.prepend(own)
				own.showModal()
			}, id)
		}

		for (let times = 0; times < 2; times++) await pressEscape(page)
		await page.waitForTimeout(300)

		assert.deepEqual(await page.evaluate(() => ['lower', 'upper'].filter((id) => document.getElementById(id).open)), [])
		assert.deepEqual(await staying(page), ['El primero'])
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('those opened before the JavaScript arrives close from the top', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const page = await context.newPage()
		let load
		const isLoaded = new Promise((done) => (load = done))
		await page.route(/\.js$/, async (request) => {
			await isLoaded
			await request.continue()
		})
		await page.goto(`${origin}/modal`, { waitUntil: 'commit' })
		await show(page, 'first')
		await show(page, 'second', 'first')
		load()
		await page.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached' })
		await addOpener(page, 'second', 'archive')
		await show(page, 'archive', 'second')

		for (let times = 0; times < 2; times++) {
			await pressEscape(page)
			await page.waitForTimeout(300)
		}

		assert.deepEqual(await staying(page), ['El primero'])
		await context.close()
	})

	test('a list that opens with the focus that the dialog gives closes before asking', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await page.locator('#key .ui-card-body').evaluate((body) => {
			body.insertAdjacentHTML('beforeend', '<input autofocus id="opens"><div popover="auto" id="list">Lista</div>')
			document.getElementById('opens').addEventListener('focus', () => document.getElementById('list').showPopover(), { once: true })
		})
		await show(page, 'key')
		await page.locator('#key input').first().fill('Servidor')
		assert.ok(await page.locator('#list').evaluate((list) => list.matches(':popover-open')))

		await pressEscape(page)

		assert.equal(await page.locator('#list').evaluate((list) => list.matches(':popover-open')), false)
		assert.deepEqual(await staying(page), ['Nueva clave'])
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('a key that is held down closes only one', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await show(page, 'first')
		await show(page, 'second', 'first')

		// The second and third are those that the keyboard repeats.
		for (let times = 0; times < 3; times++) await page.keyboard.down('Escape')
		await page.keyboard.up('Escape')
		await page.locator('#second[open]').waitFor({ state: 'detached' })

		assert.deepEqual(await staying(page), ['El primero'])
		assert.deepEqual(problems, [])
		await context.close()
	})

	// The one above is written before it in the document: what says which is on top is the order in which they were opened.
	test('one that is busy stays and lets the one above it close', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await page.getByRole('button', { exact: true, name: 'Publicar' }).first().click()
		const busy = page.locator('dialog[open]', { hasText: 'Publicar los cambios' })
		await busy.evaluate((dialog) => (dialog.id = 'publish'))
		// It never ends saving.
		await page.evaluate(() => (window.setTimeout = () => 0))
		await busy.getByRole('button', { name: 'Publicar' }).click()
		await addOpener(page, 'publish', 'archive')
		await show(page, 'archive', 'publish')
		await goOutSlowly(page)

		await pressEscape(page)
		await pressEscape(page)

		assert.deepEqual(await staying(page), ['Publicar los cambios'])
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('what is open inside the one below takes its Escape first', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/modal')
		await show(page, 'first')
		await show(page, 'second', 'first')
		await goOutSlowly(page)
		await pressEscape(page)
		const popover = await page.locator('#first > .ui-card').evaluateHandle((card) => {
			const inside = card.appendChild(document.createElement('div'))
			inside.popover = 'auto'
			inside.showPopover()
			return inside
		})

		await pressEscape(page)

		assert.equal(await popover.evaluate((inside) => inside.matches(':popover-open')), false)
		assert.deepEqual(await staying(page), ['El primero'])
		assert.deepEqual(problems, [])
		await context.close()
	})
})

test('a date without its year is shown before it is sent', async () => {
	const context = await browser.newContext({ locale: 'es-BO', reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page } = await open(context, '/date-input')
	const input = page.locator('main input.ui-input, main .ui-input-box input').first()
	await input.evaluate((element) => {
		const form = document.createElement('form')
		element.closest('.ui-field').before(form)
		form.append(element.closest('.ui-field'))
		form.dataset.sent = '0'
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			form.dataset.sent = String(Number(form.dataset.sent) + 1)
		})
	})
	const sent = () => input.evaluate((element) => Number(element.form.dataset.sent))

	await input.fill('15/01')
	await input.press('Enter')
	assert.equal(await input.inputValue(), `15/01/${new Date().getFullYear()}`)
	assert.equal(await sent(), 0)

	await input.press('Enter')
	assert.equal(await sent(), 1)
	await context.close()
})

test('a page with fill is as tall as what its bar leaves, with a sidebar and on a phone', async () => {
	for (const viewport of [
		{ height: 900, width: 1440 },
		{ height: 800, width: 390 },
	]) {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page } = await open(context, '/demo/dashboard/whatsapp')

		const { bottom, gutter, overflow } = await page.locator('.ui-page[data-fill]').evaluate((element) => ({
			bottom: element.getBoundingClientRect().bottom,
			gutter: getComputedStyle(document.documentElement).scrollbarGutter ?? 'auto',
			overflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
		}))

		assert.equal(Math.round(bottom), viewport.height)
		assert.equal(overflow, 0)
		assert.equal(gutter, 'auto', 'there is no room for a scrollbar that never comes')
		await context.close()
	}
})

test('the sheet keeps what the browser gives: hidden in an image, the dots of a text and the state of a mark', async () => {
	const context = await browser.newContext()
	const { page } = await open(context, '/prose')

	const styles = await page.evaluate(() => {
		const frame = document.createElement('div')
		// As the reset of Tailwind, in its layer.
		const sheet = document.createElement('style')
		sheet.textContent = '@layer base { ol, ul { list-style: none } }'
		document.head.append(sheet)
		frame.innerHTML = `<video hidden></video><div class="ui-prose"><ul><li>a<ul><li>b</li></ul></li></ul><ol><li>c</li></ol></div>
			<div class="ui-page-header-title"><h2>Pedido</h2><span class="ui-badge">Nuevo</span></div>`
		document.body.append(frame)
		const of = (selector, name) => getComputedStyle(frame.querySelector(selector))[name]
		return [of('video', 'display'), of('ul', 'listStyleType'), of('ul ul', 'listStyleType'), of('ol', 'listStyleType'), of('h2', 'display'), of('.ui-badge', 'display')]
	})

	assert.deepEqual(styles, ['none', 'disc', 'circle', 'decimal', 'inline', 'inline-flex'])
	await context.close()
})

test('without JavaScript, a form that is wrong goes back to its page with its search', async () => {
	const context = await browser.newContext({ javaScriptEnabled: false })
	const page = await context.newPage()
	await page.goto(`${origin}/form-errors?code=abc`)

	await page.locator('form[action="/api/projects"] button[type="submit"]').first().click()
	await page.waitForLoadState()

	const { hash, pathname, search } = new URL(page.url())
	assert.equal(pathname + search, '/form-errors?code=abc')
	assert.notEqual(hash, '')
	assert.ok((await page.locator('[aria-invalid="true"]').count()) > 0, 'it says what is wrong')
	await context.close()
})

describe('a submenu of the sidebar', () => {
	const sales = (page) => page.locator('.ui-sidebar summary', { hasText: 'Ventas' })
	const link = (page, name) => page.locator('.ui-sidebar').getByRole('link', { name })
	const wide = { reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } }

	test('without JavaScript, that of the page is open, and the others open with a click', async () => {
		const context = await browser.newContext({ ...wide, javaScriptEnabled: false })
		const page = await context.newPage()

		await page.goto(`${origin}/demo/dashboard/orders`)
		assert.equal(await link(page, 'Pedidos').getAttribute('aria-current'), 'page')
		assert.ok(await link(page, 'Pedidos').isVisible())

		await page.goto(`${origin}/demo/dashboard/products`)
		assert.equal(await link(page, 'Pedidos').isVisible(), false)
		await sales(page).click()
		await link(page, 'Pedidos').click()
		await page.waitForURL('**/orders')
		await context.close()
	})

	test('it opens on going to one of its pages, and closed it is the one that is marked', async () => {
		const context = await browser.newContext(wide)
		const { page, problems } = await open(context, '/demo/dashboard')
		assert.equal(await sales(page).getAttribute('aria-current'), null)

		// From the page and not from the menu.
		await page.locator('main a[href^="/demo/dashboard/orders"]').first().click()
		await page.waitForURL('**/orders**')
		await link(page, 'Pedidos').waitFor()
		assert.equal(await sales(page).getAttribute('aria-current'), null)

		await sales(page).press('Enter')
		await link(page, 'Pedidos').waitFor({ state: 'hidden' })
		// The browser says that it closed a little after closing it.
		await page.locator('.ui-sidebar summary[aria-current="true"]', { hasText: 'Ventas' }).waitFor()
		assert.deepEqual(problems, [])
		await context.close()
	})

	for (const [path, isOpen, mark] of [
		['orders', false, 'true'],
		['products', true, null],
	]) {
		test(`${isOpen ? 'opened' : 'closed'} before the JavaScript arrives, it stays so`, async () => {
			const context = await browser.newContext(wide)
			await context.addInitScript(() => {
				new MutationObserver((_, observer) => {
					const details = document.querySelector('.ui-sidebar details')
					if (!details || !document.querySelector('main')) return
					details.open = !details.open
					observer.disconnect()
				}).observe(document, { childList: true, subtree: true })
			})

			const { page, problems } = await open(context, `/demo/dashboard/${path}`)

			assert.equal(await link(page, 'Pedidos').isVisible(), isOpen)
			assert.equal(await sales(page).getAttribute('aria-current'), mark)
			assert.deepEqual(problems, [])
			await context.close()
		})
	}

	test('with only the icons, its pages are in a menu beside it, also with the keyboard', async () => {
		const context = await browser.newContext(wide)
		await context.addInitScript(() => localStorage.setItem('sidebar:/demo/dashboard', 'true'))
		const { page, problems } = await open(context, '/demo/dashboard/orders')
		const button = page.locator('.ui-sidebar').getByRole('button', { name: 'Ventas' })
		const menu = page.getByRole('menu', { name: 'Ventas' })
		await button.waitFor()
		assert.equal(await button.getAttribute('aria-current'), 'true')
		assert.equal(await menu.isVisible(), false)
		const list = page.locator('.ui-sidebar > .ui-card-body')
		assert.equal(await list.evaluate(({ clientWidth, scrollWidth }) => scrollWidth - clientWidth), 0, 'the icons do not move aside')
		const icons = await list.locator('.ui-nav-icon').evaluateAll((all) => all.map((icon) => icon.getBoundingClientRect()).map(({ left, width }) => `${left} ${width}`))
		assert.equal(new Set(icons).size, 1, 'that of a submenu is like the others')
		assert.equal(await page.locator('.ui-sidebar .dashboard-logo').evaluate((logo) => getComputedStyle(logo).opacity), '1', 'the logo stays, whatever it is made of')

		await button.press('Enter')
		await menu.waitFor()
		const [anchor, box] = [await button.boundingBox(), await menu.boundingBox()]
		assert.ok(box.x >= anchor.x + anchor.width, 'it does not cover the icons')
		await pressEscape(page)
		await menu.waitFor({ state: 'hidden' })
		assert.ok(await button.evaluate((element) => element === document.activeElement))

		await button.click()
		await menu.getByRole('menuitem', { name: 'Clientes' }).click()
		await page.waitForURL('**/clients')
		await menu.waitFor({ state: 'hidden' })
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('in the drawer of a phone it opens there, and choosing a page closes the drawer', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 800, width: 390 } })
		const { page, problems } = await open(context, '/demo/dashboard')
		await page.locator('.ui-navbar-toggle').click()
		const drawer = page.locator('dialog[open]')
		await drawer.locator('summary', { hasText: 'Ventas' }).click()
		await drawer.getByRole('link', { name: 'Clientes' }).click()
		await page.waitForURL('**/clients')
		await noDialogs(page)
		assert.deepEqual(problems, [])
		await context.close()
	})
})

describe('on a phone that is touched', () => {
	const viewport = { height: 800, width: 390 }
	let context

	before(async () => {
		context = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce', viewport })
		// A test cannot open a keyboard: it says what is seen of the page, as the browser does. `{}` is all of it again.
		await context.addInitScript(() => {
			const view = window.visualViewport
			let said = {}
			for (const key of ['height', 'offsetTop', 'scale']) {
				const { get } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(view), key)
				Object.defineProperty(view, key, { get: () => said[key] ?? get.call(view) })
			}
			window.see = (values) => {
				said = values
				view.dispatchEvent(new Event('resize'))
			}
		})
	})
	after(() => context.close())

	const openDialog = async (page, id) => {
		await page.locator(`[commandfor="${id}"][command="show-modal"]`).tap()
		await page.waitForFunction((dialog) => document.activeElement.closest(`#${dialog}`), id)
		await page.waitForTimeout(100)
	}

	/** What has the focus, by its id, its label or its text. */
	const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.getAttribute('aria-label') || document.activeElement.innerText.trim())

	test('a dialog without a form does not open the keyboard by itself, and one with a form does', async () => {
		const { page, problems } = await open(context, '/modal')

		await openDialog(page, 'payment')
		assert.equal(await focused(page), 'Cerrar')
		await pressEscape(page)
		await noDialogs(page)

		await openDialog(page, 'key')
		assert.ok(await page.evaluate(() => document.activeElement.matches('#key input')), 'the field of the form has the focus')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('the line of the focus of what closes a dialog is inside of its card', async () => {
		const { page, problems } = await open(context, '/modal')
		await openDialog(page, 'payment')
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')

		const out = await page.locator('#payment .ui-card-close').evaluate((button) => {
			const { outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(button)
			const card = button.closest('.ui-card').getBoundingClientRect()
			const { right, top } = button.getBoundingClientRect()
			const line = parseFloat(outlineOffset) + parseFloat(outlineWidth)
			return { isShown: outlineStyle !== 'none', right: right + line - card.right, top: card.top - (top - line) }
		})

		assert.ok(out.isShown)
		assert.ok(out.right <= 0 && out.top <= 0, JSON.stringify(out))
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a dialog that loads first does not open the keyboard when its content arrives', async () => {
		const { page, problems } = await open(context, '/modal')

		await page.locator('[commandfor="reply"][command="show-modal"]').tap()
		await page.locator('#reply textarea').waitFor()
		await page.waitForTimeout(100)

		assert.equal(await focused(page), 'Cerrar')
		assert.deepEqual(problems, [])
		await page.close()
	})

	// What goes in the body of a dialog without `form` and without footer, and what has the focus after opening it.
	const focusCases = [
		['the next control that is not written in', '<input><textarea></textarea><input type="checkbox" id="target">', 'target'],
		['a field that is only read', '<input><input readonly id="target">', 'target'],
		['not a button, which would send the field that was skipped', '<input><button>Enviar</button>', 'Cerrar'],
		['what closes it, if there is nothing else', '<input><div contenteditable>Texto</div>', 'Cerrar'],
		['the field with autofocus, which the app chose', '<input><input autofocus id="target">', 'target'],
	]

	for (const [what, html, expected] of focusCases) {
		test(`a dialog without a form gives the focus under a finger to ${what}`, async () => {
			const { page, problems } = await open(context, '/modal')
			await page.locator('#payment .ui-card').evaluate((card, content) => {
				card.querySelector('.ui-card-footer').remove()
				card.querySelector('.ui-card-body').innerHTML = content
			}, html)

			await openDialog(page, 'payment')

			assert.equal(await focused(page), expected)
			assert.deepEqual(problems, [])
			await page.close()
		})
	}

	/** A field after more than fits, to see that the body goes to it. */
	const LONG = '<input><div style="flex: none; height: 40rem"></div><input id="target">'

	const openLong = async (page, id) => {
		await page.locator(`#${id} .ui-card-body`).evaluate((body, content) => (body.innerHTML = content), LONG)
		await openDialog(page, id)
		await page.locator('#target').focus()
	}

	/** Where the card of a dialog and its parts are, in the page. */
	const places = (page, id) =>
		page.locator(`#${id}`).evaluate((dialog) => {
			const card = dialog.querySelector(':scope > .ui-card')
			const of = (element) => {
				const { bottom, top } = element.getBoundingClientRect()
				return { bottom: Math.round(bottom), top: Math.round(top) }
			}
			const body = card.querySelector(':scope > .ui-card-body')
			return { body: of(body), card: of(card), footer: of(card.querySelector(':scope > .ui-card-footer')), header: of(card.querySelector(':scope > .ui-card-header')), scrolls: body.scrollHeight > body.clientHeight, target: of(dialog.querySelector('#target')) }
		})

	const isInside = (inner, outer) => inner.top >= outer.top && inner.bottom <= outer.bottom

	/** It takes a moment to move, as with a resize of the browser. */
	const see = async (page, values) => {
		await page.evaluate((said) => window.see(said), values)
		await page.waitForTimeout(100)
	}

	for (const [name, route, id] of [
		['a modal', '/modal', 'payment'],
		['a drawer', '/drawer', 'menu'],
	]) {
		test(`${name} takes only what the keyboard leaves in sight, and goes back when it closes`, async () => {
			const { page, problems } = await open(context, route)
			await openLong(page, id)
			const before = await places(page, id)

			await see(page, { height: 420, offsetTop: 100 })
			const covered = await places(page, id)

			assert.ok(isInside(covered.card, { bottom: 520, top: 100 }), `the card is at ${JSON.stringify(covered.card)}`)
			assert.ok(isInside(covered.header, covered.card) && isInside(covered.footer, covered.card), 'its title and its footer are in sight')
			assert.ok(covered.scrolls, 'its body scrolls')
			assert.ok(isInside(covered.target, covered.body), 'the field that is being written is in sight')

			await see(page, {})
			const after = await places(page, id)

			assert.deepEqual(after.card, before.card)
			assert.deepEqual(problems, [])
			await page.close()
		})
	}

	test('the search of pages fits over the keyboard, and only its list scrolls', async () => {
		const { page } = await open(context, '/command-palette')
		await page.locator('main .ui-command-trigger').first().tap()
		await page.waitForFunction(() => document.activeElement.closest('dialog[open] .ui-search-list'))

		await see(page, { height: 360 })

		const [bottom, hidden] = await page.locator('dialog[open] .ui-card').evaluate((card) => {
			const body = card.querySelector('.ui-card-body')
			return [card.querySelector('[role="listbox"]').getBoundingClientRect().bottom, body.scrollHeight - body.clientHeight]
		})
		assert.ok(bottom <= 360 && hidden === 0, JSON.stringify({ bottom, hidden }))
		await page.close()
	})

	test('with very little in sight, the whole card scrolls and the field stays in it', async () => {
		const { page } = await open(context, '/modal')
		await openLong(page, 'payment')

		await see(page, { height: 180 })

		const { card, target } = await places(page, 'payment')
		assert.ok(card.bottom <= 180 && isInside(target, card), JSON.stringify({ card, target }))
		await page.close()
	})

	for (const [what, values, focus] of [
		['the page is zoomed in', { height: 400, scale: 2 }, '#target'],
		['the focus is on what is not written in, as Safari on iOS 26 can say that less is seen', { height: 400 }, '#payment .ui-card-footer button'],
		['less is missing than a keyboard takes', { height: 740 }, '#target'],
	]) {
		test(`a modal stays where it was when ${what}`, async () => {
			const { page } = await open(context, '/modal')
			await openLong(page, 'payment')
			await page.locator(focus).focus()
			const before = await places(page, 'payment')

			await see(page, values)

			assert.deepEqual((await places(page, 'payment')).card, before.card)
			await page.close()
		})
	}

	test('a dialog over another one, both over the keyboard, leave nothing behind when they close', async () => {
		const { page, problems } = await open(context, '/modal')
		await openDialog(page, 'first')
		await openDialog(page, 'second')
		await page.locator('#second > .ui-card').evaluate((card) => card.insertAdjacentHTML('beforeend', '<div class="ui-card-body"><input id="target"></div>'))
		await page.locator('#target').focus()
		const bare = await page.evaluate(() => document.documentElement.getAttribute('style'))

		await see(page, { height: 420 })

		for (const id of ['first', 'second']) assert.ok((await page.locator(`#${id} > .ui-card`).boundingBox()).y < 20, `${id} is at the top`)

		for (const id of ['second', 'first']) await page.locator(`#${id} > .ui-card > .ui-card-header .ui-card-close`).tap()
		await noDialogs(page)
		await page.waitForFunction(() => !document.querySelector('[data-keyboard]'))

		assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog')].map((dialog) => dialog.style.getPropertyValue('--_visible-height')).filter(Boolean)), [])
		assert.equal(await page.evaluate(() => document.documentElement.getAttribute('style')), bare)
		assert.deepEqual(problems, [])
		await page.close()
	})
})

// An error that appears on leaving makes the form longer: it waits until the pointer is released, or the button under it
// would move away and the click would be lost (https://github.com/meekojs/ui/issues/82).
describe('leaving a wrong field by pressing the button under it', () => {
	const cases = [
		['a number', '/number-input', '#en-un-formulario', 'Personas', '30'],
		['a date', '/date-input', '#en-un-formulario', 'Ida y vuelta', '31/02'],
		['a time', '/time-input', '#en-un-formulario', 'Cierra', '99'],
		['a phone', '/phone-input', '#en-un-formulario', 'Teléfono', '123'],
		['a text with `validateOn: blur`', '/input', 'main', 'Nombre', ' '],
	]

	/** The page with the form filled wrongly, the focus still in the field, and where its button is. */
	const write = async (context, [, route, form, label, written]) => {
		const { page, problems } = await open(context, route)
		const scope = page.locator(`${form} form`)
		const field = scope.getByLabel(label, { exact: true }).and(scope.locator('input:not(.ui-select-native)'))
		const button = scope.locator('button[type="submit"]')
		await page.evaluate(() => {
			globalThis.submits = 0
			document.addEventListener('submit', () => globalThis.submits++, true)
		})
		await field.fill(written)
		await button.scrollIntoViewIfNeeded()
		const { x, y } = await button.boundingBox()
		return { button, field, page, problems, top: [x + 20, y + 2] }
	}

	/** What the press changed is painted: without the wait, the button would have moved by now. */
	const painted = (page) => page.evaluate(() => new Promise((done) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done))))

	const isWrong = (field) => field.and(field.page().locator('[aria-invalid="true"]')).waitFor({ timeout: 3000 })

	for (const [device, options] of Object.entries({ desktop: { viewport: { height: 900, width: 1100 } }, phone: { viewport: { height: 800, width: 375 } }, touch: { hasTouch: true, viewport: { height: 800, width: 375 } } })) {
		for (const example of cases) {
			test(`${example[0]}, on a ${device}: a single press sends the form and says what is wrong`, async () => {
				const context = await browser.newContext({ reducedMotion: 'reduce', ...options })
				const { field, page, problems, top } = await write(context, example)

				if (options.hasTouch) await page.touchscreen.tap(...top)
				else {
					await page.mouse.move(...top)
					await page.mouse.down()
					await painted(page)
					await page.mouse.up()
				}

				await isWrong(field)
				assert.equal(await page.evaluate(() => globalThis.submits), 1)
				assert.deepEqual(problems, [])
				await context.close()
			})
		}
	}

	// The button under the field is pressed, and there is no click.
	const releases = [
		['away from the button', async (page, [x, y]) => page.mouse.move(x, y + 200, { steps: 4 }), 'left'],
		[
			'out of the window',
			async (page) =>
				page.mouse
					.move(-50, -50, { steps: 4 })
					.then(() => page.mouse.up())
					.then(() => page.mouse.move(200, 200, { steps: 2 })),
			'left',
		],
		['with the right button', async () => {}, 'right'],
	]

	for (const [how, move, button] of releases) {
		test(`released ${how}, it says what is wrong all the same`, async () => {
			const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1100 } })
			const { field, page, top } = await write(context, cases[0])

			await page.mouse.move(...top)
			await page.mouse.down({ button })
			await move(page, top)
			await page.mouse.up({ button })

			await isWrong(field)
			assert.equal(await page.evaluate(() => globalThis.submits), 0)
			await context.close()
		})
	}

	test('the error waits while the button is held', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1100 } })
		const { field, page, top } = await write(context, cases[4])

		await page.mouse.move(...top)
		await page.mouse.down()
		await painted(page)
		assert.equal(await field.getAttribute('aria-invalid'), null)
		await page.mouse.up()

		await isWrong(field)
		await context.close()
	})

	test('with the keyboard, the error comes at once', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1100 } })
		const { field } = await write(context, cases[4])

		await field.press('Tab')

		assert.equal(await field.getAttribute('aria-invalid'), 'true')
		await context.close()
	})
})

describe('a photo', () => {
	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })))
	after(() => context.close())

	const sizeOf = (locator) => locator.evaluate((element) => [element.offsetWidth, element.offsetHeight])

	test('that failed before the page had its JavaScript leaves its place, with its text', async () => {
		// The page has no JavaScript until the photo has failed.
		const page = await context.newPage()
		let release
		const held = new Promise((done) => (release = done))
		await page.route('**/*', async (route) => {
			if (route.request().resourceType() === 'script') await held
			await route.continue()
		})
		await page.goto(`${origin}/image`, { waitUntil: 'commit' })
		const photo = page.locator('img[alt="Silla de roble, vista de frente"]')
		await photo.evaluate((element) => element.scrollIntoView())
		await page.waitForFunction((element) => element.complete && element.naturalWidth === 0, await photo.elementHandle())
		release()

		const empty = page.locator('span[aria-label="Silla de roble, vista de frente"]')
		await empty.waitFor()
		const [width, height] = await sizeOf(empty)
		assert.ok(Math.abs(width / height - 4 / 3) < 0.02, `${width} x ${height}`)
		assert.equal(await empty.innerText(), 'Silla de roble, vista de frente')
		await page.close()
	})

	test('is tried again with another address, and nothing moves', async () => {
		const { page } = await open(context, '/image')
		const photo = page.locator('#changing-image')
		const button = page.getByRole('button', { name: 'Cambiar la foto' })
		await button.scrollIntoViewIfNeeded()
		await page.locator('span#changing-image').waitFor()
		const before = await sizeOf(photo)
		await button.click()
		await page.waitForFunction(() => document.querySelector('img#changing-image')?.naturalWidth > 0)
		assert.deepEqual(await sizeOf(photo), before)
		await button.click()
		await page.locator('span#changing-image').waitFor()
		assert.deepEqual(await sizeOf(photo), before)
		await page.close()
	})

	test('that is still to be asked for has not failed', async () => {
		// Nothing is asked for until the end: the page has its JavaScript, and no photo.
		const page = await context.newPage()
		let release
		const held = new Promise((done) => (release = done))
		await page.route('**/products/**', async (route) => {
			await held
			await route.continue()
		})
		await page.goto(`${origin}/image`, { waitUntil: 'commit' })
		await page.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached' })
		assert.equal(await page.locator('#con-su-proporcion img.ui-image').count(), 4)
		assert.equal(await page.locator('#sobre-cada-superficie img.ui-image').count(), 8)
		release()
		await page.close()
	})
})

describe('the notifications', () => {
	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })))
	after(() => context.close())

	const bellOf = (page, section) => page.locator(`#${section} .ui-notifications`)
	const panelOf = (page, section) => page.locator(`#${section} .ui-notifications-card`)
	const hasFocusOnTitle = (page) => page.waitForFunction(() => document.activeElement.matches('.ui-notifications-card .ui-card-title'))

	test('a bell says how many are unread, and shows no more than 99', async () => {
		const { page, problems } = await open(context, '/notifications')

		assert.equal(await bellOf(page, 'mas-de-99').getAttribute('aria-label'), 'Avisos, 128 sin leer')
		assert.equal(await bellOf(page, 'mas-de-99').innerText(), '99+')
		assert.equal(await bellOf(page, 'sin-avisos').getAttribute('aria-label'), 'Notificaciones')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('opening asks for them, and the panel is as big while they come as with them', async () => {
		const { page, problems } = await open(context, '/notifications')
		const panel = panelOf(page, 'cargando')

		await bellOf(page, 'cargando').click()
		await panel.locator('.ui-skeleton').first().waitFor()
		const waiting = await panel.boundingBox()
		await panel.getByRole('link', { name: 'Sin leer: Pedido nuevo' }).waitFor()

		assert.deepEqual(await panel.boundingBox(), waiting)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('pressing a notice closes the panel, marking them all keeps the focus in it and a new one is said', async () => {
		const { page, problems } = await open(context, '/notifications')
		const [bell, panel] = [bellOf(page, 'en-la-barra'), panelOf(page, 'en-la-barra')]

		await bell.click()
		await panel.getByRole('button', { name: 'Sin leer: Producto agotado' }).click()
		await panel.waitFor({ state: 'hidden' })
		assert.equal(await bell.getAttribute('aria-label'), 'Notificaciones, 2 sin leer')

		await bell.click()
		await panel.getByRole('button', { name: 'Marcar todas como leídas' }).press('Enter')
		await hasFocusOnTitle(page)
		assert.equal(await bell.getAttribute('aria-label'), 'Notificaciones')
		assert.equal(await panel.getByRole('button', { name: 'Marcar todas como leídas' }).count(), 0)

		await pressEscape(page)
		await page.getByRole('button', { name: 'Llega un aviso' }).click()
		await page.locator('#en-la-barra').getByRole('status').getByText('Notificaciones, 1 sin leer').waitFor()
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('after trying again the notices come, and the focus stays in the panel', async () => {
		const { page, problems } = await open(context, '/notifications')
		const panel = panelOf(page, 'con-error')

		await bellOf(page, 'con-error').click()
		await panel.getByRole('button', { name: 'Reintentar' }).press('Enter')
		await hasFocusOnTitle(page)
		await panel.getByRole('link', { name: 'Sin leer: Pedido nuevo' }).waitFor()

		assert.equal(await panel.getByRole('alert').count(), 0)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('a row of the app closes the panel too', async () => {
		const { page, problems } = await open(context, '/notifications')
		const panel = panelOf(page, 'con-su-fila')

		await bellOf(page, 'con-su-fila').click()
		await panel.getByRole('button', { name: 'Marta Vidal' }).click()

		await panel.waitFor({ state: 'hidden' })
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('on a phone the panel is as wide as the screen, without going out of it', async () => {
		const { page, problems } = await open(context, '/notifications')
		await page.setViewportSize({ height: 800, width: 375 })

		await bellOf(page, 'en-la-barra').click()
		const { width, x } = await panelOf(page, 'en-la-barra').boundingBox()

		assert.ok(width >= 355 && x >= 0 && x + width <= 375, `${x} + ${width}`)
		assert.deepEqual(problems, [])
		await page.close()
	})
})

describe('the link that is marked in a menu', () => {
	const marked = (menu) => menu.locator('a[aria-current]:not(.ui-brand)').allInnerTexts()

	for (const [what, route, menu, expected] of [
		['one with match, in a page of its routes', '/navbar', '#que-enlace-se-marca .ui-navbar', ['Piezas']],
		['not that of the home page, in one that is only under its address', '/demo/dashboard/help', '.dashboard > .ui-sidebar, .dashboard .ui-navbar', []],
	]) {
		test(`${what}, and the same in its drawer`, async () => {
			const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
			const { page, problems } = await open(context, route)
			assert.deepEqual(await marked(page.locator(menu).first()), expected)

			await page.setViewportSize({ height: 800, width: 390 })
			await page.locator(menu).locator('.ui-navbar-toggle').click()

			assert.deepEqual(await marked(page.locator('dialog[open]')), expected)
			assert.deepEqual(problems, [])
			await context.close()
		})
	}
})

describe('a bar with more links than fit', () => {
	/** What is seen of its links, and of the button that opens them. */
	const inSight = (bar) =>
		bar.evaluate((header) => {
			const box = (element) => element.getBoundingClientRect()
			const links = [...header.querySelectorAll('.ui-navbar-links a')].filter((link) => link.checkVisibility() && box(link).bottom <= box(header).bottom)
			const start = box(header.querySelector('.ui-navbar-actions')).left
			return { button: header.querySelector('.ui-navbar-toggle').checkVisibility(), links: links.length, overTheActions: links.filter((link) => box(link).right > start).length }
		})
	const all = { button: false, links: 9, overTheActions: 0 }
	const none = { button: true, links: 0, overTheActions: 0 }

	for (const javaScriptEnabled of [true, false]) {
		test(`shows all of them, or the button of its drawer and none, ${javaScriptEnabled ? 'as its width changes' : 'already without JavaScript'}`, async () => {
			const context = await browser.newContext({ javaScriptEnabled, reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
			const page = await context.newPage()
			await page.goto(`${origin}/navbar`)
			const bar = page.locator('#con-muchos-enlaces .ui-navbar')

			for (const [width, fontSize, expected] of [
				[1200, '', all],
				[900, '', none],
				[1200, '', all],
				[1200, '200%', none],
				[360, '', none],
			]) {
				await bar.evaluate(
					(header, [width, fontSize]) => {
						document.documentElement.style.fontSize = fontSize
						header.style.width = `${width}px`
					},
					[width, fontSize],
				)
				assert.deepEqual(await inSight(bar), expected, `at ${width} px ${fontSize}`)
				// Out of sight, they are not reached with the keyboard either.
				if (javaScriptEnabled) await page.waitForFunction(([isInert]) => document.querySelector('#con-muchos-enlaces nav.ui-navbar-links').inert === isInert, [expected === none])
			}
			await context.close()
		})
	}
})

test('the drawer of a bar comes out of the side it says, and takes a whole phone with drawerFull', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/navbar')
	const opener = page.locator('#con-el-cajon-a-la-derecha .ui-navbar-toggle')
	const drawer = page.locator('dialog[open]')
	/** Where it starts, and how far it is from the right of what it can take of the screen, without the room of a scrollbar. */
	const sides = async () => {
		await opener.click()
		const { width, x } = await drawer.boundingBox()
		const screen = await page.evaluate(() => {
			const probe = document.body.appendChild(document.createElement('i'))
			probe.style.cssText = 'position: fixed; inset: 0'
			const { width } = probe.getBoundingClientRect()
			probe.remove()
			return width
		})
		await pressEscape(page)
		await noDialogs(page)
		return [Math.round(x), Math.round(screen - x - width)]
	}

	const [start, rest] = await sides()
	assert.ok(start > 1000, `it starts at ${start}`)
	assert.equal(rest, 0)

	await page.setViewportSize({ height: 800, width: 375 })
	assert.deepEqual(await sides(), [0, 0])
	assert.deepEqual(problems, [])
	await context.close()
})

test('a closed submenu says how many are waiting in its pages, and open it leaves it to them', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/sidebar')
	const menu = page.locator('#con-submenus .ui-sidebar')
	const summary = menu.locator('summary', { hasText: 'Formularios' })
	const sum = summary.locator('.ui-nav-badge')

	assert.equal(await sum.isVisible(), true)
	assert.match(await summary.ariaSnapshot(), /Formularios 7 pendientes/)
	assert.equal(await menu.locator('summary', { hasText: 'Sin suma' }).locator('.ui-nav-badge').count(), 0)

	await summary.click()
	await sum.waitFor({ state: 'hidden' })

	assert.match(await menu.getByRole('link', { name: 'Texto' }).ariaSnapshot(), /Texto 2 pendientes/)
	assert.deepEqual(problems, [])
	await context.close()
})

describe('a row that is dragged', () => {
	const viewport = { height: 500, width: 1440 }

	/** Until it is at rest: the same place in two frames in a row. */
	const rest = (row) =>
		row.evaluate(
			(element) =>
				new Promise((done) => {
					let last
					const look = () => (element.scrollLeft === last ? done() : requestAnimationFrame(look), (last = element.scrollLeft))
					requestAnimationFrame(look)
				}),
		)

	const scrollOf = (row) => row.evaluate((element) => element.scrollLeft)

	/** Holds the mouse on what is at the start of the row and takes it `distance` to the left. */
	const drag = async (page, row, distance) => {
		const { height, width, x, y } = await row.boundingBox()
		const from = x + Math.min(width, 200) - 10
		await page.mouse.move(from, y + height / 2)
		await page.mouse.down()
		await page.mouse.move(from - distance, y + height / 2, { steps: 5 })
		await page.mouse.up()
	}

	const pieces = [
		['a row of the app', '[aria-label="Categorías"]', '[aria-pressed="true"]'],
		['UITabs', '.lab-narrow [role="tablist"]', '[aria-selected="true"]'],
		['UISegmentedControl', '.lab-narrow [role="radiogroup"]', 'label:has(> :checked)'],
	]

	for (const [what, selector, chosen] of pieces) {
		test(`${what} scrolls with the mouse, without pressing what is under it`, async () => {
			const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
			const { page, problems } = await open(context, '/use-drag-scroll')
			const row = page.locator(selector)
			const before = await row.locator(chosen).textContent()
			await row.scrollIntoViewIfNeeded()

			await drag(page, row, 120)

			assert.equal(await scrollOf(row), 120)
			assert.equal(await row.locator(chosen).textContent(), before)
			assert.equal(await row.getAttribute('data-drag-scrolling'), null)
			assert.deepEqual(problems, [])
			await context.close()
		})
	}

	test('UINavTabs scrolls with the mouse, without going to the page of the link under it', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page, problems } = await open(context, '/nav-tabs')
		const row = page.locator('nav.ui-tabs-list[data-slide]').first()
		await row.evaluate((element) => (element.style.maxWidth = '10rem'))
		await row.scrollIntoViewIfNeeded()
		const address = page.url()
		const start = await scrollOf(row)

		await drag(page, row, 60)

		assert.equal(await scrollOf(row), start + 60)
		assert.equal(page.url(), address)
		assert.deepEqual(problems, [])
		await context.close()
	})

	test('a press with an unsteady hand is still a click', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page } = await open(context, '/use-drag-scroll')
		const row = page.locator('[aria-label="Categorías"]')
		const second = row.getByRole('button').nth(1)
		const { height, width, x, y } = await second.boundingBox()

		await page.mouse.move(x + width / 2, y + height / 2)
		await page.mouse.down()
		await page.mouse.move(x + width / 2 - 3, y + height / 2)
		await page.mouse.up()

		assert.equal(await second.getAttribute('aria-pressed'), 'true')
		assert.equal(await scrollOf(row), 0)
		await context.close()
	})

	test('in a field the mouse selects its text, and the row stays', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page } = await open(context, '/use-drag-scroll')
		const field = page.getByRole('textbox', { name: 'Nota del pedido' })
		await field.scrollIntoViewIfNeeded()
		const { height, width, x, y } = await field.boundingBox()

		await page.mouse.move(x + width - 10, y + height / 2)
		await page.mouse.down()
		await page.mouse.move(x + 10, y + height / 2, { steps: 5 })
		await page.mouse.up()

		assert.ok(await field.evaluate((input) => input.selectionEnd > input.selectionStart))
		assert.equal(await scrollOf(field.locator('xpath=ancestor::*[contains(@class, "lab-strip")]')), 0)
		await context.close()
	})

	const releases = [
		['goes on after letting go', 'no-preference', (after) => after > 100],
		['stays where it is left with less motion', 'reduce', (after) => after === 100],
	]

	for (const [what, reducedMotion, expected] of releases) {
		test(`a row that is thrown ${what}`, async () => {
			const context = await browser.newContext({ reducedMotion, viewport })
			const { page } = await open(context, '/use-drag-scroll')
			const row = page.locator('[aria-label="Categorías"]')

			await drag(page, row, 100)
			await rest(row)

			const after = await scrollOf(row)
			assert.ok(expected(after), String(after))
			await context.close()
		})
	}

	test('the wheel moves a row sideways, and at its end goes on with the page', async () => {
		const context = await browser.newContext({ reducedMotion: 'reduce', viewport })
		const { page } = await open(context, '/use-drag-scroll')
		const row = page.locator('[aria-label="Categorías"]')
		await row.hover()

		await page.mouse.wheel(0, 100)
		await page.waitForFunction((element) => element.scrollLeft === 100, await row.elementHandle())
		assert.equal(await page.evaluate(() => window.scrollY), 0)

		await row.evaluate((element) => element.scrollTo({ behavior: 'instant', left: element.scrollWidth }))
		await page.mouse.wheel(0, 100)
		await page.waitForFunction(() => window.scrollY > 0)
		await context.close()
	})
})

describe('a part in full screen', () => {
	const viewport = { height: 600, width: 1280 }

	/** The editor of /use-fullscreen with that name, in full screen. */
	const enter = async (context, name = 'Ficha de la mesa') => {
		const { page, problems } = await open(context, '/use-fullscreen')
		const editor = page.getByRole('group', { name })
		const button = editor.getByRole('button', { name: 'Pantalla completa' })
		await button.click()
		await page.locator('[data-fullscreen]').waitFor()
		return { button, editor, page, problems }
	}

	const isWhole = async (locator) => assert.deepEqual(await locator.boundingBox(), { ...viewport, x: 0, y: 0 })

	/** What a click in the middle of `locator` would reach is in it. */
	const isOnTop = (locator) =>
		locator.evaluate((element) => {
			const { height, width, x, y } = element.getBoundingClientRect()
			return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
		})

	const leftFull = (page) => page.waitForFunction(() => !document.querySelector('[data-fullscreen], [inert]'))

	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport })))
	after(() => context.close())

	test('covers the screen from inside a split view, where it is in the page, and keeps what it has', async () => {
		const { page, problems } = await open(context, '/use-fullscreen')
		const editor = page.getByRole('group', { name: 'Ficha de la silla' })
		await editor.getByRole('textbox').fill('Silla de comedor')
		const list = editor.getByRole('list', { name: 'Cambios' })
		await list.evaluate((element) => (element.scrollTop = 60))
		await editor.evaluate((element) => (element.dataset.same = ''))
		const parent = await editor.evaluate((element) => element.parentElement.className)

		await editor.getByRole('button', { name: 'Pantalla completa' }).click()
		await isWhole(editor)

		assert.equal(await editor.evaluate((element) => element.parentElement.className), parent)
		assert.equal(await editor.getAttribute('data-same'), '')
		assert.equal(await editor.getByRole('textbox').inputValue(), 'Silla de comedor')
		assert.equal(await list.evaluate((element) => element.scrollTop), 60)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('stays in sight when the panel it is in goes out of it, as on turning a phone', async () => {
		const { editor, page } = await enter(context, 'Ficha de la silla')

		await page.setViewportSize({ height: 600, width: 500 })

		await page.waitForFunction(() => getComputedStyle(document.querySelector('.ui-split-panes')).getPropertyValue('--_stacked').trim() === '1')
		assert.ok(await editor.isVisible())
		await page.setViewportSize(viewport)
		await page.close()
	})

	test('is left with Escape, and what opened it gets the focus back, with the page where it was', async () => {
		const { page, problems } = await open(context, '/use-fullscreen')
		const button = page.getByRole('button', { name: 'Ver el plano en grande' })
		await button.evaluate((element) => element.scrollIntoView({ block: 'center' }))
		const scrolled = await page.evaluate(() => window.scrollY)
		await button.press('Enter')
		const plan = page.getByRole('group', { name: 'Plano del local' })
		await isWhole(plan)
		assert.ok(await plan.evaluate((element) => element.contains(document.activeElement)))

		await page.keyboard.press('Escape')

		await leftFull(page)
		assert.ok(await button.evaluate((element) => element === document.activeElement))
		assert.equal(await page.evaluate(() => window.scrollY), scrolled)
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('leaves the page behind without scroll or focus', async () => {
		const { editor, page } = await enter(context)
		const scrolled = await page.evaluate(() => window.scrollY)

		await page.mouse.move(viewport.width / 2, viewport.height - 20)
		await page.mouse.wheel(0, 2000)
		await page.keyboard.press('PageDown')
		for (let step = 0; step < 8; step++) {
			await page.keyboard.press('Tab')
			// Or out of the page, to the browser.
			assert.ok(await editor.evaluate((element) => element.contains(document.activeElement) || document.activeElement === document.body))
		}

		assert.equal(await page.evaluate(() => window.scrollY), scrolled)
		// Nor does any control behind take it from the code, but those of what opens over the page.
		const reached = await editor.evaluate((element) =>
			[...document.querySelectorAll('a[href], button, input, textarea, [tabindex="0"]')]
				.filter((other) => !element.contains(other) && !other.closest('dialog, [popover], .ui-toast-log'))
				.filter((other) => (other.focus(), document.activeElement === other))
				.map((other) => other.outerHTML.slice(0, 80)),
		)
		assert.deepEqual(reached, [])
		await page.close()
	})

	test('has the notices over it, those from before and those from after', async () => {
		const { page } = await open(context, '/use-fullscreen')
		const editor = page.getByRole('group', { name: 'Ficha de la mesa' })
		await editor.getByRole('button', { name: 'Guardar' }).click()
		const notices = page.locator('.ui-toast-card')
		await notices.waitFor()

		await editor.getByRole('button', { name: 'Pantalla completa' }).click()

		assert.ok(await isOnTop(notices.first()))
		await editor.getByRole('button', { name: 'Guardar' }).click()
		await notices.nth(1).waitFor()
		assert.ok(await isOnTop(notices.nth(1)))
		// And they can be pressed.
		await notices.first().getByRole('button', { name: 'Deshacer' }).click()
		await page.getByText('Deshecho').waitFor()
		await page.close()
	})

	test('has the tooltips over it', async () => {
		const { button, page } = await enter(context)

		await page.mouse.move(0, viewport.height - 1)
		await button.hover()

		const tooltip = page.getByRole('tooltip')
		await tooltip.waitFor()
		assert.ok(await isOnTop(tooltip))
		await page.close()
	})

	// What opens over it, and how: Escape closes it first, and only the next one leaves the full screen.
	const layers = [
		['its dialog', async (editor) => editor.getByRole('button', { name: 'Ayuda' }).click(), 'dialog', 'Ayuda del editor'],
		['its menu', async (editor) => editor.getByRole('button', { name: 'Más acciones' }).click(), 'menu', 'Más acciones'],
		[
			'a question of the app',
			async (editor, page) => {
				await editor.getByRole('button', { name: 'Más acciones' }).click()
				await page.getByRole('menuitem', { name: 'Vaciar' }).click()
			},
			'dialog',
			'¿Vaciar la descripción?',
		],
	]

	for (const [what, show, role, name] of layers) {
		test(`has ${what} over it, which Escape closes before leaving`, async () => {
			const { editor, page, problems } = await enter(context)

			await show(editor, page)
			const layer = page.getByRole(role, { name })
			await layer.waitFor()
			assert.ok(await isOnTop(layer))
			await pressEscape(page)
			await layer.waitFor({ state: 'hidden' })
			await noDialogs(page)
			assert.equal(await page.locator('[data-fullscreen]').count(), 1)

			await pressEscape(page)
			await leftFull(page)
			assert.deepEqual(problems, [])
			await page.close()
		})
	}

	test('in a dialog is left with an Escape, and the dialog stays', async () => {
		const { page, problems } = await open(context, '/use-fullscreen')
		await page.getByRole('button', { name: 'Abrir la ficha' }).click()
		const dialog = page.getByRole('dialog', { name: 'Ficha del banco' })
		const editor = dialog.getByRole('group', { name: 'Ficha del banco' })
		const button = editor.getByRole('button', { name: 'Pantalla completa' })
		await button.click()
		await isWhole(editor)

		await pressEscape(page)

		await leftFull(page)
		assert.ok(await dialog.isVisible())
		assert.ok(await button.evaluate((element) => element === document.activeElement))
		await pressEscape(page)
		await noDialogs(page)
		assert.deepEqual(problems, [])
		await page.close()
	})

	// Without asking it to leave: the rest of the page cannot stay blocked.
	const ends = [
		['the dialog it is in closes on its own, as on saving a form', (editor) => editor.evaluate((element) => element.closest('dialog').close())],
		['it is taken out of the page', (editor) => editor.evaluate((element) => element.remove())],
	]

	for (const [what, end] of ends) {
		test(`gives the page back when ${what}`, async () => {
			const { page } = await open(context, '/use-fullscreen')
			await page.getByRole('button', { name: 'Abrir la ficha' }).click()
			const editor = page.getByRole('dialog', { name: 'Ficha del banco' }).getByRole('group', { name: 'Ficha del banco' })
			await editor.getByRole('button', { name: 'Pantalla completa' }).click()
			await isWhole(editor)

			await end(editor)

			await leftFull(page)
			await page.close()
		})
	}

	test('is also entered and left from a menu', async () => {
		const { page } = await open(context, '/use-fullscreen')
		const editor = page.getByRole('group', { name: 'Ficha de la mesa' })
		const resize = async () => {
			await editor.getByRole('button', { name: 'Más acciones' }).click()
			await page.getByRole('menuitem', { name: 'Cambiar el tamaño' }).click()
		}

		await resize()
		await isWhole(editor)
		await resize()

		await leftFull(page)
		await page.close()
	})

	test('leaves nothing behind on going back to the page before', async () => {
		const { page, problems } = await open(context, '/')
		await page.locator('a[href="/use-fullscreen"]').last().click()
		await page.getByRole('button', { name: 'Ver el plano en grande' }).click()
		await page.locator('[data-fullscreen]').waitFor()

		await page.goBack()

		await page.waitForURL(`${origin}/`)
		await leftFull(page)
		assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY === 'hidden'), false)
		assert.deepEqual(problems, [])
		await page.close()
	})
})

describe('a canvas with cards', () => {
	let context
	before(async () => (context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1100 } })))
	after(() => context.close())

	const cardIn = (section, name) => section.locator('[data-card]').filter({ has: section.page().getByRole('button', { name, exact: true }) })

	const centerOf = async (locator) => {
		const { height, width, x, y } = await locator.boundingBox()
		return { x: x + width / 2, y: y + height / 2 }
	}

	/** Engines round what they paint in their own way. */
	const isAt = async (locator, { x, y }) => {
		const now = await centerOf(locator)
		assert.ok(Math.hypot(now.x - x, now.y - y) < 0.1, JSON.stringify({ expected: { x, y }, now }))
	}

	/** Where it is, in the units of its canvas: what its owner says. */
	const placeOf = (card) => card.evaluate((element) => [Number.parseFloat(element.style.left), Number.parseFloat(element.style.top)])

	const drag = async (page, from, by, whileHeld = async () => {}) => {
		await page.mouse.move(from.x, from.y)
		await page.mouse.down()
		await page.mouse.move(from.x + by.x, from.y + by.y, { steps: 5 })
		await whileHeld()
		await page.mouse.up()
	}

	const openProcess = async () => {
		const opened = await open(context, '/flow-canvas')
		const section = opened.page.locator('#un-proceso')
		const card = cardIn(section, 'Recordatorio')
		await section.locator('.ui-flow').scrollIntoViewIfNeeded()
		return { ...opened, card, section }
	}

	test('is framed by the server, and nothing moves when its JavaScript arrives', async () => {
		const still = await browser.newContext({ javaScriptEnabled: false, viewport: { height: 900, width: 1100 } })
		const places = async (page) => Promise.all((await page.locator('#un-proceso [data-card]').all()).map((card) => card.boundingBox()))
		const page = await still.newPage()
		await page.goto(`${origin}/flow-canvas`)
		const before = await places(page)
		const view = await page.locator('#un-proceso').locator('.ui-flow').boundingBox()
		await still.close()

		const { page: alive } = await openProcess()
		await alive.evaluate(() => window.scrollTo(0, 0))
		assert.deepEqual(await places(alive), before)
		assert.ok(
			before.every(({ height, width, x, y }) => x >= view.x && y >= view.y && x + width <= view.x + view.width && y + height <= view.y + view.height),
			'all of them are in sight',
		)
		await alive.close()
	})

	test('a card is pressed with an unsteady hand, and dragged without being pressed', async () => {
		const { card, page, problems, section } = await openProcess()
		const middle = await centerOf(card)
		const before = await placeOf(card)
		await drag(page, middle, { x: 100, y: 0 }, async () => {
			assert.deepEqual(await placeOf(card), before, 'nobody is told until it is dropped')
			assert.ok((await centerOf(card)).x > middle.x + 60, 'it goes with the pointer')
		})
		const [x, y] = await placeOf(card)
		assert.ok(x > before[0] && x % 24 === 0 && y === before[1], `${x}, ${y}`)
		assert.match(await section.locator('.ui-flow').getByRole('status').innerText(), new RegExp(`Recordatorio: horizontal ${x}, vertical ${y}`))
		assert.equal(await card.getAttribute('data-selected'), null)

		await drag(page, await centerOf(card), { x: 2, y: 1 })
		assert.equal(await card.getAttribute('data-selected'), '')
		assert.deepEqual(await placeOf(card), [x, y])

		await drag(page, await centerOf(card), { x: -100, y: -60 }, () => page.keyboard.press('Escape'))
		assert.deepEqual(await placeOf(card), [x, y], 'Escape leaves it where it was')
		assert.deepEqual(problems, [])
		await page.close()
	})

	test('the wheel scrolls the page while all of it is in sight, and with Ctrl it zooms under the pointer', async () => {
		const { card, page, section } = await openProcess()
		const scroll = () => page.evaluate(() => window.scrollY)
		const place = await centerOf(card)
		const { width: fitted } = await card.boundingBox()
		await page.mouse.move(place.x, place.y)

		await page.keyboard.down('Control')
		await page.mouse.wheel(0, -60)
		await page.waitForFunction((width) => document.querySelector('#un-proceso [data-card]').getBoundingClientRect().width > width, fitted)
		await page.keyboard.up('Control')
		const after = await centerOf(card)
		assert.ok(Math.hypot(after.x - place.x, after.y - place.y) < 1, JSON.stringify({ after, place }))

		await section.getByRole('button', { name: 'Ver todo' }).click()
		const before = await scroll()
		await page.mouse.move(place.x, place.y)
		await page.mouse.wheel(0, 120)
		await page.waitForFunction((top) => window.scrollY > top, before)
		await page.close()
	})

	test('with the keyboard, the arrows move a card and C joins it to another one', async () => {
		const { card, page, section } = await openProcess()
		const before = await placeOf(card)
		await cardIn(section, 'Taller').getByRole('button').focus()
		await page.keyboard.press('Tab')
		assert.equal(await page.evaluate(() => document.activeElement.ariaLabel), 'Recordatorio', 'Tab follows their order')
		await section.getByText('Flechas para moverlo').waitFor()

		await page.keyboard.down('ArrowRight')
		assert.deepEqual(await placeOf(card), before, 'nobody is told while the key is down')
		await page.keyboard.up('ArrowRight')
		assert.deepEqual(await placeOf(card), [before[0] + 24, before[1]])

		await page.keyboard.press('c')
		await section.getByText('Elige con cuál unir «Recordatorio»').waitFor()
		await page.keyboard.press('Tab')
		await page.keyboard.press('Enter')
		assert.equal(await section.locator('.ui-flow').getByRole('status').innerText(), 'Recordatorio lleva a Entrega.')
		assert.match(await card.getByRole('button').getAttribute('aria-description'), /Lleva a Entrega\. Viene de Cobro \(Si no\)\./)
		await page.close()
	})

	test('without dragging, its buttons move the one that is chosen and join it', async () => {
		const { card, page, section } = await openProcess()
		await cardIn(section, 'Recordatorio').click()
		const before = await placeOf(card)
		await section.getByRole('button', { name: 'Mover «Recordatorio»' }).click()
		const down = page.getByRole('button', { name: 'Abajo' })
		await down.click()
		await down.click()
		assert.deepEqual(await placeOf(card), [before[0], before[1] + 48])
		await page.keyboard.press('Escape')

		await section.getByRole('button', { name: 'Unir «Recordatorio» con otro' }).click()
		await cardIn(section, 'Pedido').click()
		await section.getByRole('button', { name: 'Quitar la línea de Recordatorio a Pedido' }).waitFor()
		await page.close()
	})

	test('a line is drawn from the side of a card to another one', async () => {
		const { page, section } = await openProcess()
		await cardIn(section, 'Entrega').click()
		const port = await centerOf(cardIn(section, 'Entrega').locator('.ui-flow-port'))
		const to = await centerOf(cardIn(section, 'Recordatorio'))
		await drag(page, port, { x: to.x - port.x, y: to.y - port.y })
		await section.getByRole('button', { name: 'Quitar la línea de Entrega a Recordatorio' }).waitFor()
		await page.close()
	})

	test('a plan that is only looked at is dragged whole, and its tables are moved when it is asked for', async () => {
		const { page } = await open(context, '/flow-canvas')
		const section = page.locator('#un-plano')
		const table = cardIn(section, 'Mesa 1')
		await section.locator('.ui-flow').scrollIntoViewIfNeeded()
		const before = await placeOf(table)
		const seen = await centerOf(table)
		await section.getByRole('button', { name: 'Acercar' }).click()
		const near = await centerOf(table)
		assert.notDeepEqual(near, seen)
		await drag(page, near, { x: 60, y: 0 })
		assert.ok(Math.abs((await centerOf(table)).x - near.x) > 30, 'the canvas goes with the pointer')
		assert.deepEqual(await placeOf(table), before)

		await section.getByRole('switch', { name: 'Mover las mesas' }).check()
		await drag(page, await centerOf(table), { x: 60, y: 0 })
		assert.ok((await placeOf(table))[0] > before[0])
		await page.close()
	})

	test('one that starts out of sight is framed when it is seen', async () => {
		const { page } = await open(context, '/flow-canvas')
		const section = page.locator('#en-algo-que-empieza-cerrado')
		await section.locator('summary').click()
		const view = await section.locator('.ui-flow').boundingBox()
		const cards = await Promise.all((await section.locator('[data-card]').all()).map((card) => card.boundingBox()))
		const [left, right] = [Math.min(...cards.map(({ x }) => x)), Math.max(...cards.map(({ width, x }) => x + width))]
		assert.ok(Math.abs(left - view.x - (view.x + view.width - right)) < 1, 'it is in the middle')
		await page.close()
	})

	test('a finger scrolls the page over a canvas that is all in sight, and two of them zoom it', async (t) => {
		if (engine !== 'chromium') return t.skip('only Chromium can be touched with two fingers')
		const phone = await browser.newContext({ hasTouch: true, isMobile: true, reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })
		const { page } = await open(phone, '/flow-canvas')
		const section = page.locator('#en-una-tarjeta-y-sin-snippets')
		await section.locator('.ui-flow').scrollIntoViewIfNeeded()
		const client = await phone.newCDPSession(page)
		const touch = (type, ...points) => client.send('Input.dispatchTouchEvent', { touchPoints: points.map(([x, y], id) => ({ id, x, y })), type })
		const card = cardIn(section, 'Pino')
		const { width } = await card.boundingBox()
		const { x, y } = await centerOf(section.locator('.ui-flow'))

		await touch('touchStart', [x, y - 20], [x, y + 20])
		await touch('touchMove', [x, y - 40], [x, y + 20])
		await touch('touchMove', [x, y - 40], [x, y + 40])
		await touch('touchEnd')
		await page.waitForFunction((before) => document.querySelector('#en-una-tarjeta-y-sin-snippets [data-card]').getBoundingClientRect().width > before, width * 1.5)
		await section.getByRole('button', { name: 'Ver todo' }).click()

		const before = await page.evaluate(() => window.scrollY)
		await touch('touchStart', [x, y])
		for (const far of [20, 50, 90]) await touch('touchMove', [x, y - far])
		await touch('touchEnd')
		await page.waitForFunction((top) => window.scrollY > top + 30, before)
		await phone.close()
	})

	test('a wheel that is not quite straight goes where it goes most: to the page, or along the canvas', async () => {
		const { page, section } = await openProcess()
		await section.getByRole('button', { name: 'Acercar' }).click()
		const card = cardIn(section, 'Cobro')
		// Where it is in the canvas: the page also scrolls.
		const state = () => card.evaluate((element) => ({ canvas: element.getBoundingClientRect().x, page: window.scrollY }))
		const { x, y } = await centerOf(section.locator('.ui-flow'))
		await page.mouse.move(x, y)

		const before = await state()
		await page.mouse.wheel(2, 40)
		// All the way: some get there little by little.
		await page.waitForFunction((top) => window.scrollY >= top + 40, before.page, { timeout: 3000 })
		assert.equal((await state()).canvas, before.canvas)

		const { page: top } = await state()
		await page.mouse.wheel(40, 2)
		await page.waitForFunction(([element, left]) => element.getBoundingClientRect().x < left, [await card.elementHandle(), before.canvas], { timeout: 3000 })
		assert.equal((await state()).page, top)
		await page.close()
	})

	test('the wheel moves what scrolls in a card while it can', async () => {
		const { card, page, section } = await openProcess()
		for (let times = 0; times < 3; times++) await section.getByRole('button', { name: 'Acercar' }).click()
		const list = await card.evaluateHandle((element) => {
			const list = document.createElement('div')
			list.style.cssText = 'height: 2rem; overflow: auto; position: relative; z-index: 1'
			list.innerHTML = '<div style="height: 4rem"></div>'
			element.querySelector('.ui-flow-content').replaceChildren(list)
			return list
		})
		await page.evaluate((element) => element.closest('.ui-flow').scrollIntoView({ block: 'center' }), list)
		const { x, y } = await centerOf(list)
		await page.mouse.move(x, y)
		await list.evaluate((element) => element.scrollTo(0, element.scrollHeight))
		const state = () => card.evaluate((element) => ({ canvas: element.getBoundingClientRect().y, page: window.scrollY }))
		const before = await state()
		await page.mouse.wheel(0, -20)
		await page.waitForFunction((element) => element.scrollTop + element.clientHeight < element.scrollHeight, list, { timeout: 3000 })
		assert.deepEqual(await state(), before)

		await list.evaluate((element) => element.scrollTo(0, 0))
		await page.mouse.wheel(0, -20)
		await page.waitForFunction(([element, top]) => element.getBoundingClientRect().y > top, [await card.elementHandle(), before.canvas], { timeout: 3000 })
		assert.equal((await state()).page, before.page, 'then it is the canvas that moves')
		await page.close()
	})

	test('a drag that is cancelled with Escape is not a press when the button is let go', async () => {
		const { card, page, section } = await openProcess()
		await drag(page, await centerOf(card), { x: 60, y: 0 }, async () => {
			await page.keyboard.press('Escape')
			// A hand takes longer than this to let go.
			await page.evaluate(() => new Promise((done) => setTimeout(done)))
		})
		assert.equal(await cardIn(section, 'Cobro').getAttribute('data-selected'), '', 'the one that was chosen still is')
		await card.click()
		assert.equal(await card.getAttribute('data-selected'), '', 'the next press is heard')
		await page.close()
	})

	test('a drag ends, and nothing moves, when the button was let go without the page knowing', async () => {
		const { card, page } = await openProcess()
		const [before, middle] = [await placeOf(card), await centerOf(card)]
		await page.evaluate(() => window.addEventListener('pointerdown', ({ pointerId }) => (globalThis.pointer = pointerId), { capture: true, once: true }))
		await drag(page, middle, { x: 60, y: 0 }, async () => {
			await card.evaluate((element, { x, y }) => element.dispatchEvent(new globalThis.PointerEvent('pointermove', { bubbles: true, buttons: 0, clientX: x + 90, clientY: y, pointerId: globalThis.pointer })), middle)
			await page.mouse.move(middle.x + 120, middle.y)
			await isAt(card, middle)
		})
		assert.deepEqual(await placeOf(card), before)
		await page.close()
	})

	test('an arrow does not drop the card that the pointer is dragging', async () => {
		const { card, page } = await openProcess()
		const [before, middle] = [await placeOf(card), await centerOf(card)]
		await drag(page, middle, { x: 60, y: 0 }, async () => {
			await page.keyboard.press('ArrowDown')
			assert.deepEqual(await placeOf(card), before)
			await page.mouse.move(middle.x + 100, middle.y)
			assert.ok((await centerOf(card)).x > middle.x + 60, 'it still goes with the pointer')
		})
		const [x, y] = await placeOf(card)
		assert.ok(x > before[0] && y === before[1], `${x}, ${y}`)
		await page.close()
	})

	const stopEditing = (section) => section.getByRole('switch', { name: 'Editar' }).evaluate((element) => element.click())

	for (const [what, stop] of Object.entries({
		'its card goes away': (section) => section.getByRole('button', { name: 'Quitar «Recordatorio»' }).click(),
		'nothing can be joined any more': stopEditing,
	})) {
		test(`a card that waits to be joined stops waiting when ${what}`, async () => {
			const { card, page, section } = await openProcess()
			await card.click()
			await section.getByRole('button', { name: 'Unir «Recordatorio» con otro' }).click()
			const note = section.getByText('Elige con cuál unir')
			await note.waitFor()
			await stop(section)
			assert.equal(await note.count(), 0)
			const other = cardIn(section, 'Entrega')
			await other.click()
			assert.equal(await other.getAttribute('data-selected'), '', 'it is only pressed')
			assert.equal(await section.getByRole('button', { name: /^Quitar la línea de .* a Entrega$/ }).count(), 1, 'the one it already had')
			await page.close()
		})
	}

	test('what is being dragged goes back when it cannot be edited any more', async () => {
		const { card, page, section } = await openProcess()
		const [before, middle] = [await placeOf(card), await centerOf(card)]
		await drag(page, middle, { x: 60, y: 0 }, async () => {
			await stopEditing(section)
			await isAt(card, middle)
		})
		assert.deepEqual(await placeOf(card), before)

		await stopEditing(section)
		await card.click()
		const port = await centerOf(card.locator('.ui-flow-port'))
		const to = await centerOf(cardIn(section, 'Entrega'))
		await drag(page, port, { x: to.x - port.x, y: to.y - port.y }, async () => {
			await stopEditing(section)
			assert.equal(await section.locator('.ui-flow-drawn').count(), 0)
		})
		assert.equal(await section.getByRole('button', { name: 'Quitar la línea de Recordatorio a Entrega' }).count(), 0)
		await page.close()
	})

	test('a card is not joined to itself, also when the cards are others with the same id', async () => {
		const { card, page, section } = await openProcess()
		await card.click()
		const port = await centerOf(card.locator('.ui-flow-port'))
		await page.mouse.move(port.x, port.y)
		await page.mouse.down()
		await page.mouse.move(port.x + 40, port.y)
		// Its owner makes all of them again to move one.
		await section.getByRole('button', { includeHidden: true, name: 'Abajo' }).evaluate((element) => element.click())
		const { x, y } = await centerOf(card)
		await page.mouse.move(x, y)
		await page.mouse.up()
		assert.equal(await section.getByRole('button', { name: 'Quitar la línea de Recordatorio a Recordatorio' }).count(), 0)
		assert.equal(await section.getByRole('button', { name: /^Quitar la línea/ }).count(), 1)
		await page.close()
	})

	test('a finger that reaches the end of the canvas takes the page along, at its own pace', async (t) => {
		if (engine !== 'chromium') return t.skip('only Chromium can be touched from here')
		const phone = await browser.newContext({ hasTouch: true, isMobile: true, reducedMotion: 'reduce', viewport: { height: 800, width: 375 } })
		const { page } = await open(phone, '/flow-canvas')
		const section = page.locator('#en-una-tarjeta-y-sin-snippets')
		for (let times = 0; times < 6; times++) await section.getByRole('button', { name: 'Acercar' }).click()
		await section.locator('.ui-flow').evaluate((element) => element.scrollIntoView({ block: 'center' }))
		const client = await phone.newCDPSession(page)
		const touch = (type, ...points) => client.send('Input.dispatchTouchEvent', { touchPoints: points.map(([x, y]) => ({ x, y })), type })
		const card = cardIn(section, 'Pino')
		const topOf = async () => (await card.boundingBox()).y
		const { x, y } = await centerOf(section.locator('.ui-flow'))
		const [before, scrolled] = [await topOf(), await page.evaluate(() => window.scrollY)]

		const STEP = 10
		const behind = []
		const lag = async (far) => far - (before - (await topOf()))
		await touch('touchStart', [x, y + 100])
		for (let far = STEP; far <= 300; far += STEP) {
			await touch('touchMove', [x, y + 100 - far])
			behind.push(await lag(far))
		}
		await touch('touchEnd')
		assert.ok((await page.evaluate(() => window.scrollY)) > scrolled + 50, 'the page has moved')
		// The browser can keep the last step until the next frame, or until the finger goes.
		assert.ok(
			behind.every((lost) => lost > -1 && lost < STEP + 1),
			`what is under the finger stays there: ${behind.map(Math.round)}`,
		)
		assert.ok(Math.abs(await lag(300)) < 1, `${await lag(300)} px behind`)
		await phone.close()
	})
})

test('a row that is dragged goes to its place, and with Escape stays where it was without opening its menu', async () => {
	const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { height: 900, width: 1440 } })
	const { page, problems } = await open(context, '/use-reorder')
	// By its attribute: looking twice for a list by its name closes the Firefox of Playwright.
	const list = page.locator('[aria-label="Canciones"]')
	const grip = list.locator('[data-grip]').first()
	const names = () => list.locator('p').allInnerTexts()
	// Its menu takes a moment to open: what opens it is the click.
	await grip.evaluate((element) => element.addEventListener('click', () => (element.dataset.pressed = '')))
	const isPressed = () => grip.evaluate((element) => 'pressed' in element.dataset)
	const dragDown = async (whileHeld = async () => {}) => {
		const { height, width, x, y } = await grip.boundingBox()
		await page.mouse.move(x + width / 2, y + height / 2)
		await page.mouse.down()
		await page.mouse.move(x + width / 2, y + height / 2 + 60, { steps: 5 })
		await whileHeld()
		await page.mouse.up()
	}

	await dragDown(async () => {
		await page.keyboard.press('Escape')
		// Nobody lets go in the same turn of the browser.
		await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)))
	})
	assert.equal((await names())[0], '1. La primera luz')
	assert.equal(await isPressed(), false)

	await dragDown()
	assert.deepEqual((await names()).slice(0, 2), ['1. Calle sin nombre', '2. La primera luz'])
	assert.equal(await isPressed(), false)

	await grip.click()
	await page.getByRole('menu').waitFor()

	assert.deepEqual(problems, [])
	await context.close()
})
