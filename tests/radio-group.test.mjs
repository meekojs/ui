import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const sheet = await sheetRules('components/public/RadioGroup/style.css')

const script = `const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
const field = { id: 'f', name: 'f', value: signal(''), invalid: signal(true), describedBy: signal(undefined), error: signal('Elige uno') }`
const radios = (html) => [...html.matchAll(/<input[^>]*>/g)].map(([tag]) => tag)
const invalidOf = (tag) => /\saria-invalid="([^"]*)"/.exec(tag)?.[1]

for (const [props, expected] of [
	['', undefined],
	['bind:invalid="false"', undefined],
	['bind:invalid="true"', 'true'],
	['bind:field="field"', 'true'],
])
	test(`SSR: UIRadioGroup ${props || 'without invalid'} puts aria-invalid=${expected} on every radio`, async (context) => {
		const html = await renderComponent(context, 'RadioGroup', `<Component legend="Plan" bind:options="options" ${props} />`, { script })
		assert.equal(radios(html).length, 2)
		for (const tag of radios(html)) assert.equal(invalidOf(tag), expected, tag)
	})

test('an invalid radio group frames its radios, or its segmented track, with the invalid border', async () => {
	const choice = await sheetRules('styles/shared/choice.css')
	assert.ok(choice.some(({ selector, declarations }) => selector.startsWith(".ui-choice__input--box[aria-invalid='true']") && declarations['border-color'] === 'var(--ui-invalid)'))
	assert.equal(styleOf(await sheetRules('styles/shared/segmented.css'), ".ui-segments:has([aria-invalid='true'])")['border-color'], 'var(--ui-invalid)')
})

const track = { SegmentedControl: 'legend="A" bind:options="options"', RadioGroup: 'legend="A" bind:options="options"', NavigationTabs: 'label="A" bind:items="[{ label: \'A\', href: \'/a\' }]"' }
const radii = async (context, component, props) => (await renderComponent(context, component, `<Component ${track[component]} ${props} />`, { script })).match(/\bui-radius-\w+/g) ?? []

// The radius of a segmented track is the same prop in the three components that have one: `lg` by default, none outside the segmented layout.
for (const component of Object.keys(track)) {
	test(`the segmented track of UI${component} takes the radius, lg by default`, async (context) => {
		const layout = component === 'SegmentedControl' ? '' : 'layout="segmented"'
		for (const [radius, expected] of Object.entries({ '': 'lg', 'radius="none"': 'none', 'radius="full"': 'full' })) assert.deepEqual(await radii(context, component, `${layout} ${radius}`), [`ui-radius-${expected}`])
	})
}

test('the radius does not round the plain layouts of a radio group and of navigation tabs', async (context) => {
	for (const component of ['RadioGroup', 'NavigationTabs']) assert.deepEqual(await radii(context, component, 'radius="full"'), [], component)
})

test('ui.defaults takes the radius of the three segmented controls, and rejects another', () => {
	validateDefaults({ segmentedControl: { radius: 'full' }, radioGroup: { radius: 'none' }, navigationTabs: { radius: 'xl' } })
	assert.throws(() => validateDefaults({ radioGroup: { radius: 'huge' } }), /invalid defaults\.radioGroup\.radius/)
})

test('the input of a segment covers its option, unseen, so that it can be checked by its role', async () => {
	const { position, inset, opacity } = styleOf(await sheetRules('styles/shared/segmented.css'), '.ui-segment__input')
	assert.deepEqual([position, inset, opacity], ['absolute', '0', 'var(--ui-opacity-hidden)'])
})

// UISegmentedControl is the same group with a track: `invalid` and `describedBy` come by props or from the field.
const segmentedScript = `const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
const field = { id: 'f', name: 'f', value: signal(''), invalid: signal(true), describedBy: signal('field-error'), error: signal('Elige uno') }`
for (const [props, invalid, describedBy] of [
	['', undefined, undefined],
	['bind:invalid="true"', 'true', undefined],
	['describedBy="hint"', undefined, 'hint'],
	['bind:field="field"', 'true', 'field-error'],
	['bind:field="field" bind:invalid="true" describedBy="hint"', 'true', 'hint'],
])
	test(`SSR: UISegmentedControl ${props || 'without props'} puts aria-invalid=${invalid} on the radios and aria-describedby=${describedBy} on the fieldset`, async (context) => {
		const html = await renderComponent(context, 'SegmentedControl', `<Component legend="Plan" bind:options="options" ${props} />`, { script: segmentedScript })
		assert.equal(radios(html).length, 2)
		for (const tag of radios(html)) assert.equal(invalidOf(tag), invalid, tag)
		assert.equal(/<fieldset[^>]*\saria-describedby="([^"]*)"/.exec(html)?.[1], describedBy)
		assert.doesNotMatch(html, /\s(?:invalid|describedby)=/i, 'they are props, not attributes to forward')
	})

// The description of an option is what its radio is described by; the snippet `option` draws the text of each one; `cards` lays them out as cards.
test('SSR: UIRadioGroup describes a radio by the description of its option, and draws the snippet and the cards', async (context) => {
	const options = "[{ value: 'home', label: 'A domicilio', description: 'De 2 a 3 días' }, { value: 'shop', label: 'En tienda' }]"
	const html = await renderComponent(context, 'RadioGroup', `<Component legend="Entrega" model="delivery" layout="cards" bind:options="${options}"><snippet name="option" params="option"><b>{option.label}!</b></snippet></Component>`, { script: "const delivery = signal('home')" })
	const [home, shop] = radios(html)
	const described = /\saria-describedby="([^"]*)"/.exec(home)?.[1]
	assert.ok(described, 'the radio names its description')
	assert.match(html, new RegExp(`<span[^>]*id="${described}"[^>]*>\\s*De 2 a 3 días\\s*</span>`))
	assert.doesNotMatch(shop, /aria-describedby/, 'an option without description has nothing to name')
	assert.match(html, /<b[^>]*>A domicilio!<\/b>/)
	assert.match(html, /<fieldset[^>]*class="[^"]*\bui-radio-group--layout-cards\b/)
	assert.match(styleOf(sheet, '.ui-radio-group--layout-cards .ui-radio-group__options')['grid-template-columns'], /^repeat\(auto-fit/, 'the options are a grid of cards')
})
