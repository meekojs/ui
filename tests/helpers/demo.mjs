import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { i18nRoot, meekoCli, meekoRoot, viteRoot } from '../../scripts/meeko-package.mjs'
import { startDevServer } from '../../scripts/test-support/dev-server.ts'
import { createFixture } from '../../scripts/test-support/fixture.ts'
import { launchBrowser } from './browser.mjs'

const packageRoot = fileURLToPath(new URL('../../', import.meta.url))
const output = fileURLToPath(new URL('../../.meeko/', import.meta.url))

/** Chooses an option of a <UISelect> by its text, with the keyboard of the select: Home opens its list, the arrows reach the option and Enter picks it. */
export async function chooseOption(page, select, name) {
	// By keyboard, as #594 did for #owner: a click can land on what is under the list while it settles in place.
	await select.focus()
	await page.keyboard.press('Home')
	const option = page.getByRole('option', { name, exact: true })
	await option.waitFor()
	const id = await option.getAttribute('id')
	const count = await page.getByRole('option').count()
	for (let step = 0; (await select.getAttribute('aria-activedescendant')) !== id; step++) {
		if (step >= count) throw new Error(`the option ${name} never became the active one`)
		await page.keyboard.press('ArrowDown')
	}
	await page.keyboard.press('Enter')
	await option.waitFor({ state: 'hidden' })
}

/**
 * Starts tests/fixtures/site, a site in two languages with a page of examples for each component, and a browser. Each
 * call works on a copy of its own, so that two test files never share the output or the cache of a server.
 */
export async function startDemo(context) {
	const fixture = await createFixture(context, output, 'site-', { links: { '@meekojs/meeko': meekoRoot, '@meekojs/ui': packageRoot, '@meekojs/i18n': i18nRoot, vite: viteRoot } })
	await cp(fileURLToPath(new URL('../fixtures/site/', import.meta.url)), fixture.root, { recursive: true })
	const { origin, stop } = await startDevServer({ root: fixture.root, cli: meekoCli, path: '/installation', startupTimeout: 75_000 })
	fixture.setStop(stop)
	const browser = await launchBrowser()
	context.after(() => browser.close())
	await mkdir(output, { recursive: true })
	return { browser, origin, output }
}
