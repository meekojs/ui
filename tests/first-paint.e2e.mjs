// A slow connection: the HTML and the styles are there and the JavaScript is not. What the server wrote has to be in
// sight meanwhile. With `position-try-fallbacks` or `anchor-size()` in a closed content, WebKit painted nothing until it
// had arrived (#1110).
import assert from 'node:assert/strict'
import test from 'node:test'
import { firefox, webkit } from 'playwright-core'

import { launchChromium } from './helpers/browser.mjs'
import { createNativeApp } from './helpers/native-app.mjs'

/** Firefox and WebKit run only when their Playwright builds are installed; Chrome always runs. */
const engines = {
	chrome: () => launchChromium(),
	firefox: () => firefox.launch({ headless: true }),
	webkit: () => webkit.launch({ headless: true }),
}

// WebKit also waits for a page that has hardly any text, whatever its styles say.
const text = 'Un texto del servidor que se lee antes de que llegue el JavaScript. '.repeat(8)

const page = `<template>
	<main style="padding: 48px;">
		<p id="text">${text}</p>
		<UIMenu ariaLabel="Acciones" bind:items="[{ label: 'Editar', value: 'edit' }]" />
		<UISelect label="Fruta" bind:options="['Manzana', 'Pera']" />
		<UITooltip text="Más detalles"><snippet name="trigger">Detalles</snippet></UITooltip>
		<UIContextMenu bind:items="[{ label: 'Copiar', value: 'copy' }]"><p>Zona</p></UIContextMenu>
	</main>
</template>
`
const route = "import { definePage } from '@meekojs/meeko/framework'\nexport const route = definePage({ render: 'prerender' })\n"

const isPainted = () => globalThis.performance.getEntriesByName('first-contentful-paint').length > 0

/** Where each closed content could go, by what it is. */
const placesOfClosed = () => Object.fromEntries([...globalThis.document.querySelectorAll('.ui-popover')].map((content) => [content.className, globalThis.getComputedStyle(content).positionTryFallbacks]))

for (const [engine, launch] of Object.entries(engines)) {
	test(`the page is painted before its JavaScript in ${engine}`, { timeout: 120_000 }, async (context) => {
		let browser
		try {
			browser = await launch()
		} catch (error) {
			if (engine === 'chrome') throw error
			context.diagnostic(`${engine} is not installed: ${error.message.split('\n')[0]}`)
			return context.skip(`${engine} is not installed`)
		}
		context.after(() => browser.close())
		const { origin } = await createNativeApp(context, { 'app/pages/slow.meeko': page, 'app/pages/slow.route.ts': route })
		const tab = await browser.newPage()
		let release
		const held = new Promise((done) => (release = done))
		await tab.route(/entry-client/, async (request) => {
			await held
			await request.continue()
		})
		await tab.goto(`${origin}/slow`, { waitUntil: 'commit' })
		await tab.locator('#text').waitFor()

		// With `waitForFunction`, WebKit says that it is painted when it is not.
		const limit = Date.now() + 5000
		while (!(await tab.evaluate(isPainted)) && Date.now() < limit) await tab.waitForTimeout(100)
		assert.ok(await tab.evaluate(isPainted), 'the text of the server is in sight')
		assert.equal(await tab.locator('html[data-meeko-hydrated]').count(), 0, 'the JavaScript had not arrived')

		// With the JavaScript every content has its places again, also closed: one that goes away stays where it was.
		release()
		await tab.locator('html[data-meeko-hydrated]').waitFor({ state: 'attached', timeout: 60_000 })
		const places = Object.entries(await tab.evaluate(placesOfClosed))
		assert.equal(places.length, 4)
		for (const [content, fallbacks] of places) assert.match(fallbacks, /flip-block/, content)
	})
}
