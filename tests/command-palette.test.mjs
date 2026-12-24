import { createRoot, signal } from '@meekojs/meeko'
import assert from 'node:assert/strict'
import test from 'node:test'

import { createCommandPalette } from '../dist/app/components/public/CommandPalette/logic.js'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules } from './helpers/ui-sheets.mjs'

/** A palette with two results, and what its keyboard handler did to the models. */
function palette() {
	const open = signal(true)
	const active = signal(0)
	let instance
	createRoot(() => {
		instance = createCommandPalette({ results: ['Copy', 'Move'], status: 'ready' }, { open, query: signal(''), active }, 'p', { open() {}, close() {}, choose() {} })
	})
	return { instance, open, active }
}

/** A keydown that records whether the handler took it over. */
function key(name, extra = {}) {
	return {
		key: name,
		isComposing: false,
		keyCode: 0,
		prevented: false,
		preventDefault() {
			this.prevented = true
		},
		...extra,
	}
}

test('command palette keys: while an input method composes, Escape, Enter and the arrows belong to it', () => {
	for (const composing of [{ isComposing: true }, { keyCode: 229 }]) {
		const { instance, open, active } = palette()
		for (const name of ['Escape', 'Enter', 'ArrowDown']) {
			const event = key(name, composing)
			instance.keydown(event)
			assert.equal(event.prevented, false, `${name} is not taken while composing`)
		}
		assert.equal(open.value, true, 'Escape does not close it')
		assert.equal(active.value, 0, 'the arrow does not move the row')
	}
})

test('command palette keys: outside a composition Escape closes it and the arrows move the row', () => {
	const { instance, open, active } = palette()
	instance.keydown(key('ArrowDown'))
	assert.equal(active.value, 1)
	instance.keydown(key('Escape'))
	assert.equal(open.value, false)
})

test('the palette closes with Esc or, with a coarse pointer or on a phone, a cross, and tells screen readers how many results there are', { timeout: 30_000 }, async (context) => {
	const render = (attributes) => renderComponent(context, 'CommandPalette', `<Component trigger="false" model="open" bind:results="['Copiar', 'Mover']" ${attributes} />`, { also: ['Icon'], script: 'const open = signal(true)' })
	const html = await render('status="ready"')
	const close = html.match(/<button[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>/g).find((button) => button.includes('Cerrar la búsqueda'))
	assert.match(close, /<kbd[^>]*>Esc<\/kbd>[\s\S]*<svg/, 'both are in the markup, so nothing flickers on hydration: the style chooses')
	assert.match(close, /class="ui-command-palette__close /)
	const sheet = await sheetRules('components/public/CommandPalette/style.css')
	for (const media of ['(pointer: coarse)', '(width < 40rem)']) {
		const found = sheet.find((rule) => rule.media === media && rule.selector === '.ui-command-palette__close > kbd')
		assert.equal(found?.declarations.display, 'none', media)
	}
	assert.match(html, /<div[^>]*role="status"[^>]*class="ui-sr-only"[^>]*>2 resultados<\/div>/)
	assert.match(await render('status="loading"'), /<div[^>]*role="status"[^>]*class="ui-sr-only"[^>]*><\/div>/, 'nothing to count while it is not ready')
})
