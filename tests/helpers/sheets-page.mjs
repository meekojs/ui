import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { launchBrowser } from './browser.mjs'

const styles = fileURLToPath(new URL('../../src/', import.meta.url))
const origin = 'http://sheets.test'
const sheets = ['reset', 'base', 'ui', 'component-sheets']

/**
 * A page with this HTML and the sheets of the package as they are in `src/`, without an app or a server: for what only
 * the CSS decides. The HTML writes the classes that a component would.
 */
export async function openSheets(context, html, options = {}) {
	const browser = await launchBrowser()
	context.after(() => browser.close())
	const page = await browser.newPage(options)
	await page.route(`${origin}/**`, async (route) => {
		const { pathname } = new URL(route.request().url())
		if (!pathname.endsWith('.css')) {
			const links = sheets.map((name) => `<link rel="stylesheet" href="/app/styles/${name}.css">`).join('')
			return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="es" data-theme="light"><head>${links}</head><body>${html}</body></html>` })
		}
		return route.fulfill({ contentType: 'text/css', body: await readFile(join(styles, pathname), 'utf8').catch(() => '') })
	})
	await page.goto(origin)
	return page
}
