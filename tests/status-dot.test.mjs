import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['StatusDot'], template, options)

test('UIStatusDot is a decorative success dot by default: aria-hidden, round, step 9 of its tone and no ring', async (context) => {
	const html = await page(context, '<UIStatusDot />')
	const dot = element(html, 'span')
	assert.equal(dot.attributes['aria-hidden'], 'true')
	assert.deepEqual(dot.classes, ['ui-component', 'ui-status-dot', 'ui-tone-success', 'ui-status-dot--size-md'])
	const rules = await sheetRules('components/public/StatusDot/style.css')
	assert.ok(underApp(rules.filter(({ selector }) => selector.startsWith('.'))), 'the keyframes have no layer')
	const look = styleOf(rules, '.ui-status-dot')
	assert.deepEqual([look['border-radius'], look['background-color'], look['box-shadow']], ['var(--ui-radius-full)', 'var(--ui-tone-9)', undefined])
	assert.equal(styleOf(rules, '.ui-status-dot--size-md').width, 'var(--ui-space-2)')
	assert.doesNotMatch(html.slice(html.indexOf('>') + 1), /<span/, 'no ring and no text')
})

test('UIStatusDot label is a text for screen readers and takes the dot out of aria-hidden', async (context) => {
	const html = await page(context, '<UIStatusDot label="En línea" />')
	assert.equal(element(html, 'span').attributes['aria-hidden'], undefined)
	assert.match(html, /<span[^>]*class="ui-sr-only"[^>]*>En línea<\/span>/)
})

test('UIStatusDot color and size choose the tone and the diameter', async (context) => {
	const primary = element(await page(context, '<UIStatusDot color="primary" size="lg" />'), 'span')
	for (const name of ['ui-tone-primary', 'ui-status-dot--size-lg']) assert.ok(primary.classes.includes(name), name)
	assert.ok(!primary.classes.includes('ui-tone-success'))
	assert.ok(element(await page(context, '<UIStatusDot size="sm" color="auto" />'), 'span').classes.includes('ui-status-dot--size-sm'))
	assert.ok(element(await page(context, '<UIStatusDot color="neutral" />'), 'span').classes.includes('ui-tone-neutral'))
})

test('UIStatusDot glow adds a halo of step 8 and pulse a ring that only moves without reduced motion', async (context) => {
	const glowing = element(await page(context, '<UIStatusDot glow />'), 'span')
	assert.ok(glowing.classes.includes('ui-status-dot--glow'))
	const html = await page(context, '<UIStatusDot pulse bind:ui="{ ping: \'my-ping\' }" />')
	const ring = element(html.slice(html.indexOf('>') + 1), 'span')
	assert.equal(ring.attributes['aria-hidden'], 'true')
	assert.deepEqual(ring.classes, ['ui-status-dot__ping', 'my-ping'])
	const rules = await sheetRules('components/public/StatusDot/style.css')
	assert.equal(styleOf(rules, '.ui-status-dot--glow')['box-shadow'], '0 0 var(--ui-space-3) var(--ui-tone-8)')
	assert.match(styleOf(rules, '.ui-status-dot__ping').animation, /^ui-ping /)
	assert.ok(rules.some(({ selector, media, declarations }) => selector === '.ui-status-dot__ping' && media === '(prefers-reduced-motion: reduce)' && declarations.animation === 'none'))
})

test('UIStatusDot sends the other attributes to the dot and merges class and ui.base', async (context) => {
	const dot = element(await page(context, '<UIStatusDot id="state" title="Estado" class="mine" bind:ui="{ base: \'my-base\' }" />'), 'span')
	assert.equal(dot.attributes.id, 'state')
	assert.equal(dot.attributes.title, 'Estado')
	for (const name of ['mine', 'my-base']) assert.ok(dot.classes.includes(name), name)
})

test('UIStatusDot has no pointer state', async () => {
	const rules = await sheetRules('components/public/StatusDot/style.css')
	for (const { selector } of rules) assert.doesNotMatch(selector, /:hover|:active/)
})

test('ui.defaults.statusDot gives color, size, class and ui, the instance wins, and it is validated', async (context) => {
	const defaults = { statusDot: { color: 'info', size: 'lg', class: 'app-dot', ui: { ping: 'app-ping' } } }
	validateDefaults(defaults)
	const themed = element(await page(context, '<UIStatusDot />', { defaults }), 'span')
	for (const name of ['ui-tone-info', 'ui-status-dot--size-lg', 'app-dot']) assert.ok(themed.classes.includes(name), name)
	const own = element(await page(context, '<UIStatusDot color="danger" size="sm" />', { defaults }), 'span')
	for (const name of ['ui-tone-danger', 'ui-status-dot--size-sm']) assert.ok(own.classes.includes(name), name)
	assert.match(await page(context, '<UIStatusDot pulse />', { defaults }), /app-ping/)
	assert.throws(() => validateDefaults({ statusDot: { size: 'xl' } }), /invalid defaults\.statusDot\.size/)
	assert.throws(() => validateDefaults({ statusDot: { pulse: true } }), /unknown option defaults\.statusDot\.pulse/)
})
