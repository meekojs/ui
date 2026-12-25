import assert from 'node:assert/strict'
import test from 'node:test'

import { themeToggleItems, themeToggleStatus } from '../dist/app/components/public/ThemeToggle/logic.js'
import { attribute, hydrateGroup, renderGroup, tags } from './helpers/group-render.mjs'

/** The state of the core's `useThemeToggle()` that the helpers read. */
function toggleState(choice) {
	return { theme: { theme: { value: choice }, resolved: { value: choice } }, choices: ['light', 'dark'], system: { light: 'light', dark: 'dark' }, known: { value: true }, interactive: { value: false } }
}

// The icon of each choice shows while the theme of its tokens is the current one: `shows: "next"` moves the tokens one choice on.
test('shows="next" paints the icon of the theme a press moves to, and the name still says both themes', () => {
	const toggle = toggleState('light')
	const icons = (shows) => themeToggleItems(toggle, { shows }).map((item) => [item.name, item.icon])
	assert.deepEqual(icons(undefined), [
		['light', 'light system-light'],
		['dark', 'dark system-dark'],
	])
	assert.deepEqual(icons('next'), [
		['light', 'dark system-dark'],
		['dark', 'light system-light'],
	])
	const items = themeToggleItems(toggle, { shows: 'next' })
	assert.equal(themeToggleStatus(toggle, items, {}).label, 'Tema: claro. Cambiar a oscuro')
})

/**
 * A `@meekojs/meeko/framework` whose `useThemeToggle()` has the `pinned` of the core 2.11, which the installed one does
 * not have; `undefined` leaves it out, as an older core does. The choices that the toggle makes go to `globalThis.themeChoices`.
 */
const frameworkWith = (pinned) => `
export const useRoute = () => ({ url: { value: '/' } })
export const useThemeToggle = () => ({
	theme: { theme: { value: 'light' }, resolved: { value: 'light' }, set: (choice) => (globalThis.themeChoices ??= []).push(choice) },
	choices: ['light', 'dark'],
	system: undefined,
	known: { value: true },
	interactive: { value: false },
	${pinned === null ? '' : `pinned: { value: ${JSON.stringify(pinned)} },`}
})
`

const template = '<UIThemeToggle id="cycle" /><UIThemeToggle id="select" mode="select" />'

/** The buttons of both modes and the radio group, as the server renders them. */
async function renderToggles(context, pinned, options = {}) {
	const html = await renderGroup(context, ['ThemeToggle'], template, { stubs: { framework: frameworkWith(pinned) }, ...options })
	const [cycle, ...radios] = tags(html, /^<button/)
	return { cycle, radios, group: tags(html, /role="radiogroup"/)[0] }
}

const disabled = (markup) => /\sdisabled[\s=>]/.test(markup)

test('a page that fixes its theme renders the toggle disabled and named after it, also in other languages and with own texts', async (context) => {
	const cases = [
		{ options: {}, name: 'Tema fijado por esta página' },
		{ options: { locale: 'en' }, name: 'Theme set by this page' },
		{ options: { messages: { messages: { es: { themeToggle: { pinned: 'Tema fijo' } } } } }, name: 'Tema fijo' },
	]
	for (const { options, name } of cases) {
		const { cycle, radios, group } = await renderToggles(context, 'dark', options)
		assert.deepEqual([cycle, ...radios].map(disabled), [true, true, true])
		assert.equal(attribute(cycle, 'aria-label'), name)
		assert.equal(attribute(group, 'aria-label'), name)
	}
	const html = await renderGroup(context, ['ThemeToggle'], '<UIThemeToggle bind:messages="{ pinned: \'Sólo oscuro\' }" />', { stubs: { framework: frameworkWith('dark') } })
	assert.equal(attribute(tags(html, /^<button/)[0], 'aria-label'), 'Sólo oscuro', 'the prop wins')
})

test('without a fixed theme, or with a core that has no `pinned`, the toggle stays enabled and keeps its names', async (context) => {
	for (const pinned of [undefined, null]) {
		const { cycle, radios, group } = await renderToggles(context, pinned)
		assert.deepEqual([cycle, ...radios].map(disabled), [false, false, false])
		assert.equal(attribute(cycle, 'aria-label'), 'Tema: claro. Cambiar a oscuro')
		assert.equal(attribute(group, 'aria-label'), 'Tema')
	}
})

test('the arrow keys do not change the theme of a disabled radio group', async (context) => {
	for (const [pinned, chosen] of [
		['dark', []],
		[undefined, ['dark']],
	]) {
		globalThis.themeChoices = []
		const { root, release } = await hydrateGroup(context, ['ThemeToggle'], '<UIThemeToggle mode="select" />', { stubs: { framework: frameworkWith(pinned) }, attach: true })
		const radio = root.querySelector('[role=radio]')
		radio.dispatchEvent(new radio.ownerDocument.defaultView.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
		assert.deepEqual(globalThis.themeChoices, chosen)
		release()
	}
})
