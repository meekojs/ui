import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const sheet = await sheetRules('components/public/FieldGroup/style.css')

const page = (context, template, options) => render(context, ['FieldGroup'], template, options)
const attribute = (markup, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(markup)?.[1]
const tags = (html, pattern) => [...html.matchAll(/<[a-z][^>]*>/g)].map(([value]) => value).filter((value) => pattern.test(value))
const classes = (markup) => (attribute(markup, 'class') ?? '').split(' ')
const disabled = (markup) => /\sdisabled(?:=""|[\s>/])/.test(markup)

test('UIFieldGroup with a legend is a fieldset named by it, with the description as its help and the fields in the grid', async (context) => {
	const html = await page(context, '<UIFieldGroup legend="Contacto" description="Ayuda del grupo"><snippet name="default"><input name="a" /></snippet></UIFieldGroup>')
	const root = element(html, 'fieldset')
	assert.ok(root.classes.includes('ui-field-group'))
	assert.equal(styleOf(sheet, '.ui-field-group').display, 'flex')
	assert.ok(!/<div[^>]*>\s*<legend/.test(html), 'the legend is a child of the fieldset')
	assert.match(html, /<legend[^>]*>\s*Contacto\s*<\/legend>/)
	const description = tags(html, /^<p/)[0]
	assert.equal(root.attributes['aria-describedby'], attribute(description, 'id'))
	assert.match(html, /<p[^>]*>\s*Ayuda del grupo\s*<\/p>/)
	assert.equal(disabled(root.tag), false)
	const grid = tags(html, /^<div/)[0]
	assert.ok(classes(grid).includes('ui-field-group__items'))
	assert.equal(styleOf(sheet, '.ui-field-group')['--_gap'], 'var(--ui-space-4)')
	for (const [name, value] of Object.entries({ display: 'grid', 'grid-template-columns': 'repeat(1, minmax(0, 1fr))', 'align-items': 'flex-start', gap: 'var(--_gap)' })) assert.equal(styleOf(sheet, '.ui-field-group__items')[name], value, name)
	assert.match(html, /<input name="a">/)
})

test('UIFieldGroup without a legend is a div that only lays out, with no legend and no description link', async (context) => {
	const html = await page(context, '<UIFieldGroup description="Sin leyenda"><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.doesNotMatch(html, /<fieldset|<legend/)
	const root = element(html, 'div')
	assert.ok(root.classes.includes('ui-field-group'))
	assert.equal(root.attributes['aria-describedby'], undefined)
	assert.match(html, /Sin leyenda/)
})

test('UIFieldGroup takes a legend with its own content from the snippet, and shows the footer row only when given', async (context) => {
	const html = await page(context, '<UIFieldGroup><snippet name="legend">Datos de <em>contacto</em></snippet><snippet name="default"><input /></snippet><snippet name="footer"><button>Enviar</button></snippet></UIFieldGroup>')
	assert.match(html, /<fieldset/)
	assert.match(html, /<legend[^>]*>\s*Datos de <em>contacto<\/em>\s*<\/legend>/)
	const footer = tags(html, /^<div/).at(-1)
	assert.ok(classes(footer).includes('ui-field-group__footer'))
	assert.match(html, /<button>Enviar<\/button>\s*<\/div>/)
	const without = await page(context, '<UIFieldGroup legend="A"><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.equal(tags(without, /^<div/).length, 1, 'only the grid of fields')
})

test('UIFieldGroup disabled is a fieldset disabled, with or without a legend, and a plain group is not', async (context) => {
	const withLegend = await page(context, '<UIFieldGroup legend="A" disabled><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.equal(disabled(element(withLegend, 'fieldset').tag), true)
	const withoutLegend = await page(context, '<UIFieldGroup disabled><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.equal(disabled(element(withoutLegend, 'fieldset').tag), true)
	assert.doesNotMatch(withoutLegend, /<legend/)
	const enabled = await page(context, '<UIFieldGroup legend="A"><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.equal(disabled(element(enabled, 'fieldset').tag), false)
})

test('UIFieldGroup columns, gap, divided and hideLegend change the classes of the group', async (context) => {
	const html = await page(context, '<UIFieldGroup legend="A" columns="2" gap="lg" hideLegend><snippet name="default"><input /></snippet></UIFieldGroup>')
	const root = element(html, 'fieldset').classes
	assert.ok(root.includes('ui-field-group--columns-2') && root.includes('ui-field-group--gap-lg'), root.join(' '))
	assert.equal(styleOf(sheet, '.ui-field-group--gap-lg')['--_gap'], 'var(--ui-space-6)')
	assert.ok(classes(tags(html, /^<legend/)[0]).includes('ui-sr-only'))
	const divided = await page(context, '<UIFieldGroup divided><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.ok(element(divided, 'div').classes.includes('ui-field-group--divided'))
	const own = '.ui-field-group.ui-field-group--divided'
	assert.equal(styleOf(sheet, own)['margin-inline'], 'calc(var(--card-padding) * -1)')
	assert.equal(styleOf(sheet, `${own}:first-child`)['margin-block-start'], 'calc(var(--card-padding) * -1)')
	assert.equal(styleOf(sheet, `${own} > .ui-field-group__items > *`).padding, 'var(--card-padding)')
	assert.match(styleOf(sheet, `${own} > .ui-field-group__items > :not(:last-child)`)['border-block-end'], /var\(--ui-border\)$/)
	assert.equal(styleOf(sheet, own)['--_gap'], '0', 'divided rows touch')
})

test('without props a group is one column with a gap of md; divided closes its rows with a line over the footer', async (context) => {
	const plain = element(await page(context, '<UIFieldGroup legend="A"><snippet name="default"><input /></snippet></UIFieldGroup>'), 'fieldset')
	assert.deepEqual(
		plain.classes.filter((name) => name.startsWith('ui-field-group--')),
		[],
	)
	assert.equal(styleOf(sheet, '.ui-field-group')['--_gap'], 'var(--ui-space-4)')
	assert.match(styleOf(sheet, '.ui-field-group.ui-field-group--divided > .ui-field-group__footer')['border-block-start'], /var\(--ui-border\)$/)
	const hidden = await page(context, '<UIFieldGroup legend="A" hideLegend><snippet name="default"><input /></snippet></UIFieldGroup>')
	assert.ok(element(hidden, 'legend').classes.includes('ui-sr-only'))
})

test('ui and class add classes to the slots and ui.defaults.fieldGroup is validated and applied', async (context) => {
	const html = await page(context, '<UIFieldGroup legend="A" description="B" class="mine" bind:ui="{ legend: \'my-legend\', description: \'my-description\', items: \'my-items\', footer: \'my-footer\' }"><snippet name="default"><input /></snippet><snippet name="footer"><b>f</b></snippet></UIFieldGroup>')
	assert.ok(element(html, 'fieldset').classes.includes('mine'))
	assert.ok(classes(tags(html, /^<legend/)[0]).includes('my-legend'))
	assert.ok(classes(tags(html, /^<p/)[0]).includes('my-description'))
	assert.ok(classes(tags(html, /^<div/)[0]).includes('my-items'))
	assert.ok(classes(tags(html, /^<div/)[1]).includes('my-footer'))

	const defaults = { fieldGroup: { class: 'app-group', gap: 'sm', ui: { legend: 'app-legend' } } }
	validateDefaults(defaults)
	const applied = await page(context, '<UIFieldGroup legend="A"><snippet name="default"><input /></snippet></UIFieldGroup>', { defaults })
	assert.ok(element(applied, 'fieldset').classes.includes('app-group'))
	assert.ok(classes(tags(applied, /^<legend/)[0]).includes('app-legend'))
	assert.ok(element(applied, 'fieldset').classes.includes('ui-field-group--gap-sm'))
	assert.throws(() => validateDefaults({ fieldGroup: { columns: '2' } }), /unknown option defaults\.fieldGroup\.columns/)
})

// `columns` is the number or the text of it, as in <UIDescriptionList>.
for (const [columns, expected] of [
	['columns="2"', 'ui-field-group--columns-2'],
	['bind:columns="2"', 'ui-field-group--columns-2'],
	['bind:columns="3"', 'ui-field-group--columns-3'],
])
	test(`UIFieldGroup with ${columns} lays its fields out as ${expected}`, async (context) => {
		const html = await page(context, `<UIFieldGroup ${columns}><snippet name="default"><input /></snippet></UIFieldGroup>`)
		assert.ok(element(html, 'div').classes.includes(expected), expected)
	})
