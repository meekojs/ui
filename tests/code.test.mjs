import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['Code'], template, options)

test('UICode is a <code> with the colors of the code of UI, its content against the tag and relative to the text', async (context) => {
	const html = await page(context, '<UICode title="Archivo">meeko.config.ts</UICode>')
	assert.match(html, /^<code[^>]*>meeko\.config\.ts<\/code>$/)
	const code = element(html, 'code')
	assert.equal(code.attributes.title, 'Archivo')
	assert.deepEqual(code.classes, ['ui-component', 'ui-code', 'ui-variant-soft', 'ui-code--color-code', 'ui-code--size-inherit'])
	const rules = await sheetRules('components/public/Code/style.css')
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-code')['font-family'], 'var(--ui-font-mono)')
	assert.equal(styleOf(rules, '.ui-code:not(.ui-variant-plain)').padding, 'var(--ui-prose-code-padding)')
	const soft = styleOf(rules, '.ui-code--color-code.ui-variant-soft')
	assert.deepEqual([soft['background-color'], soft.color], ['var(--ui-color-code-soft)', 'var(--ui-color-code-text)'])
	assert.equal(styleOf(rules, '.ui-code--size-inherit')['font-size'], 'var(--ui-prose-code-size)')
})

test('UICode outline draws the border, plain only the family, and a color of the catalog paints with its tone', async (context) => {
	const outline = element(await page(context, '<UICode variant="outline">x</UICode>'), 'code')
	assert.deepEqual(outline.classes.slice(2, 4), ['ui-variant-outline', 'ui-code--color-code'])
	const plain = element(await page(context, '<UICode variant="plain">x</UICode>'), 'code')
	assert.ok(plain.classes.includes('ui-variant-plain'))
	const primary = element(await page(context, '<UICode color="primary" variant="outline" size="sm">x</UICode>'), 'code')
	for (const name of ['ui-tone-primary', 'ui-variant-outline', 'ui-code--size-sm']) assert.ok(primary.classes.includes(name), name)
	assert.ok(!primary.classes.includes('ui-code--color-code'))
	const neutral = element(await page(context, '<UICode color="neutral">x</UICode>'), 'code')
	for (const name of ['ui-tone-neutral', 'ui-variant-soft', 'ui-code--color-neutral']) assert.ok(neutral.classes.includes(name), name)
	const rules = await sheetRules('components/public/Code/style.css')
	assert.equal(styleOf(rules, '.ui-code--color-code.ui-variant-outline')['border-color'], 'var(--ui-color-code-border)')
	assert.equal(styleOf(rules, '.ui-code--color-neutral:not(.ui-variant-plain)').color, 'var(--ui-foreground)', 'a neutral fragment has the text of the paragraph')
	for (const { selector, declarations } of rules) if (selector.includes('ui-variant-plain') && !selector.includes(':not(')) assert.fail(`plain paints nothing: ${selector} ${Object.keys(declarations)}`)
})

test('UICode takes no pointer state: it is not a control', async (context) => {
	const html = await page(context, '<UICode color="primary">x</UICode><UICode color="danger" variant="outline">y</UICode>')
	assert.doesNotMatch(html, /hover:|active:/)
})

test('ui.defaults.code gives class, variant, color and size, the prop of the instance wins, and it is validated', async (context) => {
	const defaults = { code: { class: 'app-code', color: 'neutral', variant: 'outline', size: 'md' } }
	validateDefaults(defaults)
	const code = element(await page(context, '<UICode>x</UICode>', { defaults }), 'code')
	for (const name of ['app-code', 'ui-tone-neutral', 'ui-variant-outline', 'ui-code--size-md']) assert.ok(code.classes.includes(name), name)
	const own = element(await page(context, '<UICode color="code" variant="soft">x</UICode>', { defaults }), 'code')
	assert.ok(own.classes.includes('ui-code--color-code') && own.classes.includes('ui-variant-soft'))
	assert.throws(() => validateDefaults({ code: { color: 'brand' } }), /defaults\.code\.color/)
})
