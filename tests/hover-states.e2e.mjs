import assert from 'node:assert/strict'
import test from 'node:test'

import { startDemo } from './helpers/demo.mjs'

/*
 * What a control looks like under the pointer, checked against the token that the state promises and not against a color,
 * so that a change of palette does not break it. Each group opens a page once; each case points at `point` and reads the
 * computed style of `read` (of `point` without it):
 * - `becomes`: each property changes to its token.
 * - `keeps`: each property stays as it was, and is its token when there is one.
 */
/** A neutral surface button inside a neutral surface, where the panel and the control are the same step. */
const surfaceButton = { name: 'a surface button on a neutral surface changes its background', point: (page) => page.getByRole('button', { name: 'Exportar' }), becomes: { backgroundColor: '--ui-control-hover' } }

const groups = [
	{
		path: '/components/hover-states',
		cases: [
			{ name: 'a link of the sidebar is highlighted', point: (page) => page.getByRole('link', { name: 'Proyectos' }), becomes: { backgroundColor: '--ui-hover', color: '--ui-foreground' } },
			{ name: 'the current link of the sidebar keeps its color', point: (page) => page.getByRole('link', { name: 'Inicio', exact: true }), keeps: { backgroundColor: '--ui-accent-3', color: '--ui-accent-11' } },
			{ name: 'the current link of a navigation menu keeps its color', point: (page) => page.getByRole('link', { name: 'Estados' }), keeps: { backgroundColor: '--ui-selected', color: '--ui-foreground' } },
			{ name: 'a conversation is highlighted', point: (page) => page.getByRole('button', { name: 'Luis Gómez' }), becomes: { backgroundColor: '--ui-hover' } },
			{ name: 'the chosen conversation keeps its color', point: (page) => page.getByRole('button', { name: 'Ana Pérez' }).and(page.locator('[aria-current]')), keeps: { backgroundColor: '--ui-accent-3', color: '--ui-foreground' } },
			{ name: 'the button that shows a password darkens its icon', point: (page) => page.locator('input[type="password"] + button'), becomes: { color: '--ui-foreground' } },
			{ name: 'a disabled button does not react', point: (page) => page.getByRole('button', { name: 'Sin permiso' }), keeps: { backgroundColor: null, borderTopColor: null, color: null } },
			surfaceButton,
		],
	},
	{
		path: '/components/hover-states',
		open: (page) => page.evaluate(() => (globalThis.document.documentElement.dataset.theme = 'light')),
		cases: [{ ...surfaceButton, name: `${surfaceButton.name} in the light theme` }],
	},
	{
		path: '/components/hover-states',
		open: (page) => page.getByRole('button', { name: /^Acme/ }).click(),
		cases: [
			{ name: 'an account to switch to is highlighted', point: (page) => page.getByRole('button', { name: 'Globex' }), becomes: { backgroundColor: '--ui-hover' } },
			{ name: 'the account in use keeps its color', point: (page) => page.getByRole('button', { name: /^Acme Cuenta actual/ }), keeps: { backgroundColor: '--ui-accent-3', color: '--ui-foreground' } },
			{ name: 'a disabled account does not react', point: (page) => page.getByRole('button', { name: 'Initech' }), keeps: { backgroundColor: null, color: null } },
		],
	},
	{
		path: '/components/button',
		cases: [{ name: 'a link of the header is highlighted', point: (page) => page.getByRole('banner').getByRole('link', { name: 'Instalación' }), becomes: { backgroundColor: '--ui-hover', color: '--ui-foreground' } }],
	},
	{
		path: '/components/navigation-menu',
		cases: [{ name: 'a link of a navigation menu is highlighted', point: (page) => page.getByRole('link', { name: 'GitHub' }).first(), becomes: { backgroundColor: '--ui-hover', color: '--ui-foreground' } }],
	},
	{
		path: '/components/modal',
		cases: [{ name: 'a solid button takes the hover step of its tone', point: (page) => page.getByRole('button', { name: 'Abrir confirmación' }), becomes: { backgroundColor: '--ui-tone-10' } }],
	},
	{
		path: '/components/modal',
		open: (page) => page.getByRole('button', { name: 'Modal declarativo' }).click(),
		cases: [{ name: 'the button that closes a modal is highlighted', point: (page) => page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }), becomes: { backgroundColor: '--ui-hover', color: '--ui-foreground' } }],
	},
	{
		path: '/components/popover',
		cases: [{ name: 'the trigger of a popover is highlighted', point: (page) => page.locator('.ui-popover__trigger').first(), becomes: { backgroundColor: '--ui-control-hover' } }],
	},
	{
		path: '/components/menubar',
		cases: [{ name: 'the trigger of a menubar is highlighted', point: (page) => page.locator('.ui-menubar__trigger').first(), becomes: { backgroundColor: '--ui-hover' } }],
	},
	{
		path: '/components/command-palette',
		cases: [{ name: 'the trigger of the command palette is highlighted', point: (page) => page.locator('.ui-command-palette__trigger'), becomes: { backgroundColor: '--ui-field-hover', color: '--ui-foreground' } }],
	},
	{
		path: '/components/command-palette',
		open: (page) => page.locator('.ui-command-palette__trigger').click(),
		cases: [
			{
				name: 'the Esc key follows the color of its button',
				point: (page) => page.getByRole('dialog').locator('button:has(> kbd)'),
				read: (page) => page.getByRole('dialog').locator('button > kbd'),
				becomes: { color: '--ui-foreground' },
			},
			{ name: 'a result of the command palette is highlighted', point: (page) => page.getByRole('option').nth(2), becomes: { backgroundColor: '--ui-active' } },
		],
	},
]

/** The computed `properties` of an element, once no transition of its own is left to finish. */
async function styleOf(element, properties) {
	return element.evaluate(async (node, names) => {
		await Promise.all(node.getAnimations().map((animation) => animation.finished))
		const style = globalThis.getComputedStyle(node)
		return Object.fromEntries(names.map((name) => [name, style[name]]))
	}, properties)
}

/** The color that each token has where the element is: a probe next to its content reads it. */
async function tokensOf(element, tokens) {
	return element.evaluate((node, wanted) => {
		// A key or a button can hold the probe; it inherits the tone and the theme from there.
		const probe = node.appendChild(globalThis.document.createElement('span'))
		const colors = Object.fromEntries(
			Object.entries(wanted).map(([property, token]) => {
				probe.style.color = `var(${token})`
				return [property, globalThis.getComputedStyle(probe).color]
			}),
		)
		probe.remove()
		return colors
	}, tokens)
}

test('the controls change under the pointer as their state promises', { timeout: 180_000 }, async (context) => {
	const { browser, origin } = await startDemo(context)
	const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })

	for (const { path, open, cases } of groups) {
		await page.goto(origin + path, { waitUntil: 'networkidle' })
		await open?.(page)
		for (const { name, point, read = point, becomes, keeps } of cases) {
			await context.test(name, async () => {
				await page.mouse.move(0, 0)
				const element = read(page)
				await element.waitFor()
				const expected = becomes ?? keeps
				const properties = Object.keys(expected)
				const tokens = Object.fromEntries(Object.entries(expected).filter(([, token]) => token !== null))
				const promised = await tokensOf(element, tokens)
				const rest = await styleOf(element, properties)

				await point(page).hover()
				const hovered = await styleOf(element, properties)

				assert.ok(await point(page).evaluate((node) => node.matches(':hover')), 'the pointer is not on the control')
				for (const property of properties) {
					if (becomes) assert.notEqual(rest[property], promised[property], `${property} is already ${expected[property]} without the pointer`)
					else assert.equal(hovered[property], rest[property], `${property} changes under the pointer`)
					if (expected[property] !== null) assert.equal(hovered[property], promised[property], `${property} should be ${expected[property]}`)
				}
			})
		}
	}
})
