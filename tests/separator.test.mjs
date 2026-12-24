import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['Separator'], template, options)
const sheet = () => sheetRules('components/public/Separator/style.css')

test('UISeparator is a decorative horizontal line by default: role none, no aria and a 1px line of the border', async (context) => {
	const html = await page(context, '<UISeparator />')
	const line = element(html, 'div')
	assert.equal(line.attributes.role, 'none')
	assert.equal(line.attributes['aria-orientation'], undefined)
	assert.equal(line.attributes['aria-label'], undefined)
	assert.deepEqual(line.classes, ['ui-component', 'ui-separator', 'ui-separator--orientation-horizontal'])
	const rules = await sheet()
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-separator--orientation-horizontal').width, '100%')
	assert.equal(styleOf(rules, '.ui-separator--orientation-horizontal:not(.ui-separator--labeled)').height, 'var(--ui-border-width)')
	assert.equal(styleOf(rules, '.ui-separator:not(.ui-separator--labeled)')['background-color'], 'var(--ui-border)')
	assert.doesNotMatch(html, /<span/)
})

test('UISeparator vertical stretches in a flex row with a width of the border', async (context) => {
	const line = element(await page(context, '<UISeparator orientation="vertical" />'), 'div')
	assert.deepEqual(line.classes, ['ui-component', 'ui-separator', 'ui-separator--orientation-vertical'])
	const rules = await sheet()
	assert.equal(styleOf(rules, '.ui-separator--orientation-vertical')['align-self'], 'stretch')
	const { display, width, height } = styleOf(rules, '.ui-separator--orientation-vertical:not(.ui-separator--labeled)')
	assert.deepEqual([display, width, height], ['inline-block', 'var(--ui-border-width)', undefined])
})

test('UISeparator with decorative false is a role separator with its orientation, and the label is its name', async (context) => {
	const horizontal = element(await page(context, '<UISeparator bind:decorative="false" />'), 'div')
	assert.equal(horizontal.attributes.role, 'separator')
	assert.equal(horizontal.attributes['aria-orientation'], 'horizontal')
	const vertical = element(await page(context, '<UISeparator orientation="vertical" bind:decorative="false" label="Sección" />'), 'div')
	assert.equal(vertical.attributes.role, 'separator')
	assert.equal(vertical.attributes['aria-orientation'], 'vertical')
	assert.equal(vertical.attributes['aria-label'], 'Sección')
})

test('UISeparator with a label paints the text between two pseudo-element lines, from the label or the snippet', async (context) => {
	const byProp = await page(context, '<UISeparator label="o continúa con" bind:ui="{ label: \'my-label\' }" class="mine" />')
	const box = element(byProp, 'div')
	assert.equal(box.attributes.role, 'none')
	for (const name of ['ui-separator--labeled', 'mine']) assert.ok(box.classes.includes(name), name)
	const rules = await sheet()
	for (const side of ['before', 'after']) {
		const line = styleOf(rules, `.ui-separator--labeled::${side}`)
		assert.deepEqual([line.flex, line['background-color']], ['1', 'var(--ui-border)'], side)
	}
	assert.equal(styleOf(rules, '.ui-separator--labeled')['background-color'], undefined, 'the box is not the line')
	assert.match(byProp, /<span[^>]*my-label[^>]*>o continúa con<\/span>/)
	assert.ok(element(byProp, 'span').classes.includes('ui-separator__label'))
	assert.equal(styleOf(rules, '.ui-separator__label').color, 'var(--ui-foreground-muted)')
	const bySnippet = await page(context, '<UISeparator><snippet name="default"><b>o</b></snippet></UISeparator>')
	assert.match(bySnippet, /<span[^>]*><b>o<\/b><\/span>/)
})

test('ui.defaults.separator gives class and ui, and is validated', async (context) => {
	const defaults = { separator: { class: 'app-separator', ui: { label: 'app-label' } } }
	validateDefaults(defaults)
	const html = await page(context, '<UISeparator label="x" />', { defaults })
	assert.ok(element(html, 'div').classes.includes('app-separator'))
	assert.ok(element(html, 'span').classes.includes('app-label'))
	assert.throws(() => validateDefaults({ separator: { orientation: 'vertical' } }), /unknown option defaults\.separator\.orientation/)
})
