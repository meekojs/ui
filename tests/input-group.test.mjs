import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const sheet = await sheetRules('components/public/InputGroup/style.css')

test('UIInputGroup renders the complements around the control, in order, and only the ones that were given', async (context) => {
	const html = await renderGroup(context, ['InputGroup'], '<UIInputGroup><snippet name="start"><span>https://</span></snippet><input name="site" /><snippet name="end"><span>.com</span></snippet></UIInputGroup>')
	assert.match(html, /<span>https:\/\/<\/span>.*<input name="site">.*<span>\.com<\/span>/)
	assert.equal(tags(html, /^<div/).length, 4)
	const without = await renderGroup(context, ['InputGroup'], '<UIInputGroup><input /></UIInputGroup>')
	assert.equal(tags(without, /^<div/).length, 2)
})

test('UIInputGroup renders the top and bottom rows across the whole width', async (context) => {
	const html = await renderGroup(context, ['InputGroup'], '<UIInputGroup><snippet name="top"><span>T</span></snippet><textarea></textarea><snippet name="bottom"><span>B</span></snippet></UIInputGroup>')
	const rows = tags(html, /^<div/)
	assert.equal(rows.length, 4)
	assert.ok(classes(rows[1]).includes('ui-input-group__top'))
	assert.ok(classes(rows.at(-1)).includes('ui-input-group__bottom'))
	for (const row of ['top', 'bottom']) assert.equal(styleOf(sheet, `.ui-input-group__${row}`)['grid-column'], '1 / -1')
	assert.match(html, /<span>T<\/span>.*<textarea>.*<span>B<\/span>/)
})

test('the group is the field: it paints the border and the ring when the control is focused or invalid, and the control keeps none', () => {
	const control = ":is(input, textarea, select, [role='combobox'])"
	assert.equal(styleOf(sheet, '.ui-input-group')['border-color'], 'var(--ui-border-strong)')
	// The focus, or the open list of a select, which keeps it.
	assert.match(styleOf(sheet, `.ui-input-group:has(${control}:focus-visible, [role='combobox'][aria-expanded='true'])`).outline, /var\(--ui-focus\)$/)
	assert.equal(styleOf(sheet, `.ui-input-group:has(${control}[aria-invalid='true'])`)['border-color'], 'var(--ui-invalid)')
	assert.equal(styleOf(sheet, `.ui-input-group:has(${control}:disabled)`).opacity, 'var(--ui-opacity-disabled)')
	// The inner control loses its own border, background and focus ring: the group paints them.
	const inner = sheet.find(({ selector }) => selector === `.ui-input-group__control ${control}`)
	assert.equal(inner.layer, 'ui.compose')
	assert.equal(inner.declarations['border-width'], '0')
	assert.equal(inner.declarations['background-color'], 'transparent')
	assert.equal(styleOf(sheet, `.ui-input-group__control ${control}:focus-visible`).outline, 'none')
})

test('size and radius are the classes of the box, and each side keeps the padding of the size', async (context) => {
	const render = async (props) => classes(tag(await renderGroup(context, ['InputGroup'], `<UIInputGroup ${props}><input /></UIInputGroup>`), /^<div/))
	const small = await render('size="sm" radius="full"')
	assert.ok(small.includes('ui-size-sm') && small.includes('ui-radius-full'), small.join(' '))
	const plain = await render('')
	assert.ok(plain.includes('ui-size-md') && plain.includes('ui-radius-md'), plain.join(' '))
	assert.equal(styleOf(sheet, '.ui-input-group__start')['padding-inline-start'], 'var(--_field-inset)')
	assert.equal(styleOf(sheet, '.ui-input-group__end')['padding-inline-end'], 'var(--_field-inset)')
})

test('ui.defaults.inputGroup is validated and applied to the root, and the group has no role', async (context) => {
	assert.doesNotThrow(() => validateDefaults({ inputGroup: { class: 'mine' } }))
	assert.throws(() => validateDefaults({ inputGroup: { size: 'sm' } }))
	const html = await renderGroup(context, ['InputGroup'], '<UIInputGroup><input /></UIInputGroup>', { defaults: { inputGroup: { class: 'mine' } } })
	const root = tag(html, /^<div/)
	assert.ok(classes(root).includes('mine'))
	assert.equal(attribute(root, 'role'), undefined)
})
