import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const piece = await sheetRules('styles/shared/choice.css')
const checkbox = await sheetRules('components/public/Checkbox/style.css')
const toggle = await sheetRules('components/public/Switch/style.css')
const slider = await sheetRules('components/public/Slider/style.css')

const input = (html) => /<input[^>]*>/.exec(html)[0]
/** The classes of the wrapper of the text: the first `<span>` after the input. */
const contentOf = (html) => /<span[^>]*class="([^"]*)"/.exec(html)?.[1].split(' ') ?? []

// `indeterminate` is a Checkbox state: the DOM property needs the script, but `aria-checked="mixed"` is rendered with the HTML.
for (const [props, mixed] of [
	['', false],
	['bind:indeterminate="false"', false],
	['bind:indeterminate="true"', true],
	['bind:indeterminate="true" model="signal(true)"', true],
])
	test(`SSR: UICheckbox ${props || 'without indeterminate'} ${mixed ? 'says mixed' : 'has no aria-checked'}`, async (context) => {
		const html = await renderComponent(context, 'Checkbox', `<Component label="Aceptar" ${props} />`)
		if (mixed) assert.match(input(html), /\saria-checked="mixed"/)
		else assert.doesNotMatch(input(html), /aria-checked/)
	})

test('the checkbox draws the dash of an indeterminate state with the accent of its context', () => {
	const box = '.ui-choice__input--check:indeterminate'
	assert.equal(styleOf(piece, box)['background-color'], 'var(--ui-accent-9)')
	assert.equal(styleOf(piece, box)['border-color'], 'var(--ui-accent-9)')
	assert.equal(styleOf(piece, `${box}::before`)['background-color'], 'var(--ui-accent-contrast)')
	assert.match(styleOf(piece, `${box}::before`)['clip-path'], /^inset/)
})

// `hideLabel` takes the label off the DOM and gives it to the control as its `aria-label`, in a checkbox and in a switch.
for (const component of ['Checkbox', 'Switch'])
	for (const [props, hidden, takesRoom] of [
		['', false, true],
		['hideLabel', true, false],
		['hideLabel description="Ayuda"', true, true],
	])
		test(`SSR: UI${component} ${props || 'by default'} ${hidden ? 'names the input with aria-label and writes no text' : 'shows the label'}`, async (context) => {
			const html = await renderComponent(context, component, `<Component label="Aceptar" ${props} />`)
			assert.equal(/<span[^>]*>Aceptar<\/span>/.test(html), !hidden, 'the text of the label is in the DOM only when it is shown')
			assert.equal(/\saria-label="Aceptar"/.test(input(html)), hidden, 'the hidden label is the name of the input')
			// With nothing else to show, the wrapper of the text takes no box, so the gap of the row leaves no empty space.
			const content = contentOf(html)
			assert.ok(content.includes('ui-choice__text'))
			assert.equal(content.includes('ui-choice__text--bare'), !takesRoom)
			assert.equal(styleOf(piece, '.ui-choice__text--bare').display, 'contents')
		})

// The names that the app gives win over what the component derives from `label`, which stays the name otherwise.
for (const component of ['Checkbox', 'Switch'])
	for (const [props, expected] of [
		['aria-label="Usar DATABASE_URL en el build"', { label: 'Usar DATABASE_URL en el build', labelledby: null }],
		['hideLabel aria-label="Usar DATABASE_URL en el build"', { label: 'Usar DATABASE_URL en el build', labelledby: null }],
		['error="Falta" aria-label="Usar DATABASE_URL en el build"', { label: 'Usar DATABASE_URL en el build', labelledby: null }],
		['aria-labelledby="titulo"', { label: null, labelledby: 'titulo' }],
		['error="Falta" aria-labelledby="titulo"', { label: null, labelledby: 'titulo' }],
		['error="Falta"', { label: null, labelledby: /-label$/ }],
	])
		test(`SSR: UI${component} ${props} names the input with the name of the app, or with its label`, async (context) => {
			const html = await renderComponent(context, component, `<Component label="Build" ${props} />`)
			const attribute = (name) => new RegExp(`\\s${name}="([^"]*)"`).exec(input(html))?.[1] ?? null
			for (const [key, name] of [
				['label', 'aria-label'],
				['labelledby', 'aria-labelledby'],
			]) {
				if (expected[key] instanceof RegExp) assert.match(attribute(name), expected[key], name)
				else assert.equal(attribute(name), expected[key], name)
			}
		})

// `size` goes from `xs` to `xl` as in the fields: the row has the height of a control of that size, and `md` is the control of always.
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl']
for (const [component, required] of [
	['Checkbox', ''],
	['Switch', ''],
	['Slider', ''],
])
	test(`UI${component} takes the class of each size, and md is the default`, async (context) => {
		const root = async (props) => /class="([^"]*)"/.exec(await renderComponent(context, component, `<Component label="A" ${required} ${props} />`))[1].split(' ')
		for (const size of SIZES) assert.ok((await root(`size="${size}"`)).includes(`ui-size-${size}`), size)
		assert.ok((await root('')).includes('ui-size-md'))
	})

test('a row is as tall as a control of its size, and the box of a checkbox, the track of a switch and the thumb of a slider scale with it', () => {
	assert.equal(styleOf(piece, '.ui-choice--row')['min-height'], 'var(--_size-height, var(--ui-control-height-md))')
	assert.equal(styleOf(checkbox, '.ui-checkbox.ui-size-lg')['--_box'], 'var(--ui-space-5)')
	assert.equal(styleOf(checkbox, '.ui-checkbox.ui-size-xs')['--_mark'], 'var(--ui-space-2)')
	assert.equal(styleOf(toggle, '.ui-switch.ui-size-sm > .ui-switch__input')['--ui-switch-width'], 'var(--ui-space-8)')
	assert.equal(styleOf(toggle, '.ui-switch.ui-size-xl > .ui-switch__input')['--ui-switch-thumb'], 'calc(var(--ui-space-1) * 5.5)')
	assert.equal(styleOf(slider, '.ui-slider.ui-size-xl')['--ui-slider-thumb'], 'var(--ui-space-6)')
	assert.equal(styleOf(slider, '.ui-slider.ui-size-xs')['--ui-slider-track'], 'var(--ui-space-0-5)')
})

test('the legend and the labels of a UIDateRange scale with its size', async () => {
	const sheet = await sheetRules('components/public/DateRange/style.css')
	const text = (sizes, part) => styleOf(sheet, `.ui-date-range:is(${sizes}) .ui-date-range__${part}`)['font-size']
	assert.equal(text('.ui-size-xs, .ui-size-sm', 'field-label'), 'var(--ui-font-size-xs)')
	assert.equal(text('.ui-size-lg, .ui-size-xl', 'legend'), 'var(--ui-font-size-md)')
})

test('ui.defaults takes the size of the controls and rejects another', () => {
	validateDefaults({ checkbox: { size: 'sm' }, switch: { size: 'lg' }, slider: { size: 'xs' }, dateRange: { size: 'xl' } })
	assert.throws(() => validateDefaults({ checkbox: { size: 'huge' } }), /invalid defaults\.checkbox\.size/)
})
