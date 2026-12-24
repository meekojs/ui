import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleAt, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['Spinner'], template, options)

test('UISpinner is a status named by the loading message, with the ring of a busy button and no tone of its own', async (context) => {
	const html = await page(context, '<UISpinner />')
	const ring = element(html, 'span')
	assert.equal(ring.attributes.role, 'status')
	assert.equal(ring.attributes['aria-label'], 'Cargando')
	assert.equal(ring.attributes['aria-hidden'], undefined)
	assert.deepEqual(ring.classes, ['ui-component', 'ui-spinner', 'ui-spinner-ring', 'ui-spinner--size-md'], 'no tone: it inherits currentColor')
	const rules = await sheetRules('components/public/Spinner/style.css')
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-spinner--size-md').width, 'var(--ui-spinner-size-md)')
	const shared = await sheetRules('styles/shared/visuals.css')
	const drawn = styleOf(shared, '.ui-spinner-ring')
	assert.deepEqual([drawn['border-radius'], drawn['border-inline-end-color']], ['var(--ui-radius-full)', 'transparent'])
	assert.match(drawn.animation, /^ui-spin /)
	assert.ok(shared.some(({ selector, media, declarations }) => selector === '.ui-spinner-ring' && media === '(prefers-reduced-motion: reduce)' && declarations.animation === 'none'))
})

test('UISpinner label, size, color and decorative change the status and the box', async (context) => {
	const named = element(await page(context, '<UISpinner label="Guardando" size="lg" color="danger" class="mine" bind:ui="{ base: \'my-base\' }" />'), 'span')
	assert.equal(named.attributes['aria-label'], 'Guardando')
	for (const name of ['ui-spinner--size-lg', 'ui-tone-danger', 'ui-spinner--color-tone', 'mine', 'my-base']) assert.ok(named.classes.includes(name), name)
	assert.ok(element(await page(context, '<UISpinner size="sm" color="auto" />'), 'span').classes.includes('ui-tone-auto'))
	const decorative = element(await page(context, '<UISpinner decorative />'), 'span')
	assert.equal(decorative.attributes['aria-hidden'], 'true')
	assert.equal(decorative.attributes.role, undefined)
	assert.equal(decorative.attributes['aria-label'], undefined)
})

test('ui.defaults.spinner gives size, color, class and ui, the instance wins, and it is validated', async (context) => {
	const defaults = { spinner: { size: 'sm', color: 'success', class: 'app-spinner' } }
	validateDefaults(defaults)
	const themed = element(await page(context, '<UISpinner />', { defaults }), 'span')
	for (const name of ['ui-spinner--size-sm', 'ui-tone-success', 'app-spinner']) assert.ok(themed.classes.includes(name), name)
	assert.ok(element(await page(context, '<UISpinner size="lg" />', { defaults }), 'span').classes.includes('ui-spinner--size-lg'))
	assert.throws(() => validateDefaults({ spinner: { size: 'xl' } }), /invalid defaults\.spinner\.size/)
})

test('the busy button paints the same ring as UISpinner, which stands still with reduced motion', async () => {
	const ring = await sheetRules('styles/shared/visuals.css')
	const button = await sheetRules('components/public/Button/style.css')
	const busy = ".ui-button[aria-busy='true']::before"
	const { width, height, content, ...painted } = styleOf(button, busy)
	assert.deepEqual(painted, styleOf(ring, '.ui-spinner-ring'))
	assert.equal(styleAt(button, '(prefers-reduced-motion: reduce)', busy).animation, 'none')
	assert.equal(styleAt(ring, '(prefers-reduced-motion: reduce)', '.ui-spinner-ring').animation, 'none')
})
