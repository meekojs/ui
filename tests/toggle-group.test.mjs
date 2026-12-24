import assert from 'node:assert/strict'
import test from 'node:test'

import { nextToggleGroupModel, toggleGroupKeyTarget, toggleGroupStop, toggleGroupValues } from '../dist/app/lib/forms/toggle-group.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const sheet = await sheetRules('components/public/ToggleGroup/style.css')
const joined = await sheetRules('styles/shared/joined.css')

const items = [
	{ value: 'a', label: 'A' },
	{ value: 'b', label: 'B' },
	{ value: 'c', label: 'C' },
]

test('toggleGroupValues reads the model of either type', () => {
	assert.deepEqual(toggleGroupValues(undefined), [])
	assert.deepEqual(toggleGroupValues('a'), ['a'])
	assert.deepEqual(toggleGroupValues(['a', 'b']), ['a', 'b'])
})

test('nextToggleGroupModel chooses, releases and keeps the order of the items', () => {
	// single: chooses, releases the chosen one, and `required` keeps one on.
	assert.equal(nextToggleGroupModel('single', items, undefined, 'b', false), 'b')
	assert.equal(nextToggleGroupModel('single', items, 'a', 'b', false), 'b')
	assert.equal(nextToggleGroupModel('single', items, 'b', 'b', false), undefined)
	assert.equal(nextToggleGroupModel('single', items, 'b', 'b', true), 'b')
	// multiple: adds and removes, always in the order of the items.
	assert.deepEqual(nextToggleGroupModel('multiple', items, ['c'], 'a', false), ['a', 'c'])
	assert.deepEqual(nextToggleGroupModel('multiple', items, ['a', 'c'], 'a', false), ['c'])
	assert.deepEqual(nextToggleGroupModel('multiple', items, undefined, 'b', false), ['b'])
})

test('toggleGroupKeyTarget moves with the arrows of the orientation, wraps, skips disabled items and reverses in rtl', () => {
	const disabled = [false, true, false, false]
	assert.equal(toggleGroupKeyTarget('ArrowRight', 0, disabled), 2)
	assert.equal(toggleGroupKeyTarget('ArrowRight', 3, disabled), 0)
	assert.equal(toggleGroupKeyTarget('ArrowLeft', 0, disabled), 3)
	assert.equal(toggleGroupKeyTarget('Home', 3, disabled), 0)
	assert.equal(toggleGroupKeyTarget('End', 0, disabled), 3)
	// The arrows of the other axis do nothing.
	assert.equal(toggleGroupKeyTarget('ArrowDown', 0, disabled), undefined)
	assert.equal(toggleGroupKeyTarget('ArrowDown', 0, disabled, 'vertical'), 2)
	assert.equal(toggleGroupKeyTarget('ArrowRight', 0, disabled, 'vertical'), undefined)
	assert.equal(toggleGroupKeyTarget('ArrowRight', 0, disabled, 'horizontal', true), 3)
	assert.equal(toggleGroupKeyTarget('a', 0, disabled), undefined)
})

test('toggleGroupStop picks the item that Tab reaches', () => {
	const disabled = [true, false, false]
	assert.equal(toggleGroupStop(disabled, [false, false, true], undefined), 2)
	assert.equal(toggleGroupStop(disabled, [false, false, false], undefined), 1)
	assert.equal(toggleGroupStop(disabled, [false, false, true], 1), 1)
	// A focused item that became disabled is not a stop.
	assert.equal(toggleGroupStop(disabled, [false, false, false], 0), 1)
	assert.equal(toggleGroupStop([true, true], [false, false], undefined), -1)
})

test('UIToggleGroup renders a labelled group of aria-pressed buttons, with the model on and no roving tabindex before hydrating', async (context) => {
	const script = `const items = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }, { value: 'c', label: 'C' }]; const single = signal('a'); const multiple = signal(['a', 'c'])`
	const html = await renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="Alineación" model:value="single" bind:items="items" /><UIToggleGroup label="Formato" type="multiple" orientation="vertical" model:value="multiple" bind:items="items" />', { script })
	const groups = tags(html, /^<div role="group"/)
	assert.equal(groups.length, 2)
	assert.equal(attribute(groups[0], 'aria-label'), 'Alineación')
	assert.ok(classes(groups[0]).includes('ui-joined') && !classes(groups[0]).includes('ui-joined--vertical'))
	assert.ok(classes(groups[1]).includes('ui-joined--vertical'))
	const buttons = tags(html, /^<button/)
	assert.equal(buttons.length, 6)
	assert.deepEqual(
		buttons.map((button) => attribute(button, 'aria-pressed')),
		['true', 'false', 'false', 'true', 'false', 'true'],
	)
	assert.ok(buttons.every((button) => attribute(button, 'type') === 'button'))
	assert.match(buttons[1], /\sdisabled/)
	// Before hydrating every item enters the Tab order: the roving tabindex needs the script.
	assert.ok(buttons.every((button) => attribute(button, 'tabindex') === undefined))
	// An item has the look of a UIToggle: that of UIButton, outline by default.
	for (const name of ['ui-button', 'ui-variant-outline', 'ui-tone-neutral', 'ui-toggle-group__item']) assert.ok(classes(buttons[0]).includes(name), name)
})

test('UIToggleGroup names an iconOnly item with its label', async (context) => {
	const script = `const items = [{ value: 'l', label: 'Izquierda', icon: 'M2 2h4' }]; const value = signal('l')`
	const html = await renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="Alineación" iconOnly model:value="value" bind:items="items" />', { script })
	const button = tag(html, /^<button/)
	assert.equal(attribute(button, 'aria-label'), 'Izquierda')
	assert.match(html, /<svg[^>]*aria-hidden="true"/)
})

test('UIToggleGroup draws the count of an item apart and says it in the name of the button', async (context) => {
	const script = `const items = [{ value: 'w', label: 'Tienda web', count: 4 }, { value: 'p', label: 'Tienda física' }]; const value = signal('w')`
	const html = await renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="Canal" model:value="value" bind:items="items" />', { script })
	const [web, physical] = tags(html, /^<button/)
	assert.equal(attribute(web, 'aria-label'), 'Tienda web, 4')
	assert.match(html, /<span class="ui-toggle-group__count">4<\/span>/)
	assert.equal(styleOf(sheet, '.ui-toggle-group__count')['font-variant-numeric'], 'tabular-nums')
	assert.equal(attribute(physical, 'aria-label'), undefined)
})

test('ui.defaults.toggleGroup chooses the look of the items, and its variants are validated', async (context) => {
	assert.doesNotThrow(() => validateDefaults({ toggleGroup: { variant: 'soft', color: 'primary', class: 'mine' } }))
	assert.throws(() => validateDefaults({ toggleGroup: { size: 'nope' } }))
	const script = `const items = [{ value: 'a', label: 'A' }]; const value = signal('a')`
	const html = await renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="X" model:value="value" bind:items="items" />', { script, defaults: { toggleGroup: { variant: 'solid', color: 'primary', class: 'mine' } } })
	assert.ok(classes(tag(html, /^<div role="group"/)).includes('mine'))
	const solid = renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="X" model:value="value" bind:items="items" />', { script })
	assert.notDeepEqual(classes(tag(html, /^<button/)), classes(tag(await solid, /^<button/)))
})

test('the underline variant of UIToggleGroup marks the chosen item with a line and paints no background on any state', async (context) => {
	const script = `const items = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]; const value = signal('a')`
	const html = await renderGroup(context, ['Toggle', 'ToggleGroup'], '<UIToggleGroup label="Categoría" variant="underline" required model:value="value" bind:items="items" />', { script })
	// A row of tabs, not one piece, that wraps on a narrow screen instead of cutting the last one.
	assert.deepEqual(classes(tag(html, /^<div role="group"/)), ['ui-component', 'ui-toggle-group', 'ui-toggle-group--variant-underline'])
	assert.equal(styleOf(sheet, '.ui-toggle-group--variant-underline')['flex-wrap'], 'wrap')
	assert.ok(!joined.some(({ selector }) => selector.includes('ui-toggle-group')))
	const item = '.ui-toggle-group--variant-underline > .ui-toggle-group__item'
	// In `ui.compose`, so that its transparent background wins over every state of the button.
	const rules = sheet.filter(({ selector }) => selector.startsWith(item))
	assert.ok(rules.length > 0 && rules.every(({ layer }) => layer === 'ui.compose'))
	assert.deepEqual(
		rules.filter(({ declarations }) => 'background-color' in declarations).map(({ selector, declarations }) => [selector, declarations['background-color']]),
		[[item, 'transparent']],
	)
	assert.equal(styleOf(sheet, `${item}[aria-pressed='true']`)['border-block-end-color'], 'var(--ui-tone-9)')
	assert.equal(styleOf(sheet, `${item}[aria-pressed='true'].ui-tone-neutral`)['border-block-end-color'], 'var(--ui-accent-9)')
})
