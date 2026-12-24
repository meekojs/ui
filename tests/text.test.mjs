import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['Text'], template, options)

test('UIText is a <span> that inherits everything by default, with its content against the tags', async (context) => {
	const html = await page(context, '<UIText>Hola</UIText>')
	assert.match(html, /^<span[^>]*>Hola<\/span>$/)
	assert.deepEqual(element(html, 'span').classes, ['ui-component', 'ui-text'])
})

test('UIText as chooses the element and the other attributes reach it', async (context) => {
	const heading = await page(context, '<UIText as="h2" id="title" data-testid="t" aria-describedby="hint">Productos</UIText>')
	const tag = element(heading, 'h2')
	assert.equal(tag.attributes.id, 'title')
	assert.equal(tag.attributes['data-testid'], 't')
	assert.equal(tag.attributes['aria-describedby'], 'hint')
	assert.match(heading, /^<h2[^>]*>Productos<\/h2>$/)
	const label = element(await page(context, '<UIText as="label" for="email">Correo</UIText>'), 'label')
	assert.equal(label.attributes.for, 'email')
	const time = element(await page(context, '<UIText as="time" datetime="2026-12-06">6 dic</UIText>'), 'time')
	assert.equal(time.attributes.datetime, '2026-12-06')
})

test('UIText size is a step of the scale with its line height and tracking, or a role that reads its tokens', async (context) => {
	const step = element(await page(context, '<UIText size="md">x</UIText>'), 'span')
	assert.ok(step.classes.includes('ui-type-md'))
	const scale = await sheetRules('styles/shared/type.css')
	assert.deepEqual(styleOf(scale, '.ui-type-md'), { 'font-size': 'var(--ui-font-size-md)', 'line-height': 'var(--ui-line-height-snug)', 'letter-spacing': 'var(--ui-tracking-snug)' })
	const role = element(await page(context, '<UIText as="h2" size="heading-md">x</UIText>'), 'h2')
	assert.ok(role.classes.includes('ui-type-heading-md'))
	assert.deepEqual(styleOf(scale, '.ui-type-heading-md'), { 'font-size': 'var(--ui-text-heading-md-size)', 'line-height': 'var(--ui-text-heading-md-line-height)', 'letter-spacing': 'var(--ui-text-heading-md-tracking)' })
})

test('UIText color, weight, font, align, wrap and truncate each add their class, under the class of the consumer', async (context) => {
	const html = await page(context, '<UIText as="p" color="muted" weight="semibold" font="display" align="center" wrap="balance" truncate class="mine">x</UIText>')
	const text = element(html, 'p')
	for (const name of ['ui-text--color-muted', 'ui-text--weight-semibold', 'ui-text--font-display', 'ui-text--align-center', 'ui-text--wrap-balance', 'ui-text--truncate', 'mine']) assert.ok(text.classes.includes(name), name)
	const tone = element(await page(context, '<UIText color="danger">x</UIText>'), 'span')
	for (const name of ['ui-tone-danger', 'ui-text--color-tone']) assert.ok(tone.classes.includes(name), name)
	const rules = await sheetRules('components/public/Text/style.css')
	assert.ok(underApp(rules), 'a utility of the consumer replaces them')
	assert.equal(styleOf(rules, '.ui-text--color-tone').color, 'var(--ui-tone-11)')
	assert.equal(styleOf(rules, '.ui-text--font-display')['font-family'], 'var(--ui-font-display)')
})

test('every --ui-text-* and --ui-font-display token that the sheets read is declared in tokens.css', async () => {
	const tokens = await readFile(new URL('../src/app/styles/tokens.css', import.meta.url), 'utf8')
	const sheets = [...(await sheetRules('styles/shared/type.css')), ...(await sheetRules('components/public/Text/style.css'))]
	const read = new Set(
		sheets.flatMap(
			({ declarations }) =>
				Object.values(declarations)
					.join(' ')
					.match(/--ui-(?:text-(?!\d)[\w-]+-(?:size|line-height|tracking)|font-display)/g) ?? [],
		),
	)
	assert.equal(read.size, 7 * 3 + 1)
	for (const name of read) assert.match(tokens, new RegExp(`${name}:`), name)
})

test('ui.defaults.text gives class, and is validated', async (context) => {
	const defaults = { text: { class: 'app-text' } }
	validateDefaults(defaults)
	assert.ok(element(await page(context, '<UIText>x</UIText>', { defaults }), 'span').classes.includes('app-text'))
	assert.throws(() => validateDefaults({ text: { size: 'md' } }), /unknown option defaults\.text\.size/)
})
