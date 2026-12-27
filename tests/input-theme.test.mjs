import { createRoot, provide } from '@meekojs/meeko'
import { compile } from '@meekojs/meeko/compiler'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { uiDefaultsKey } from '../dist/app/lib/theme/defaults.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { meekoUrl } from '../scripts/meeko-package.mjs'
import { renderGroup } from './helpers/group-render.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'
import { relink, sourcesWithImports } from './helpers/ui-source.mjs'

const components = ['Input', 'Textarea']

/** Compiles UIInput and UITextarea and a page that uses them, and renders it in SSR with the given `ui.defaults`. */
async function render(context, template, defaults) {
	const parent = fileURLToPath(new URL('../.meeko/', import.meta.url))
	await mkdir(parent, { recursive: true })
	const directory = await mkdtemp(parent + 'input-theme-')
	context.after(() => rm(directory, { recursive: true, force: true }))
	const runtime = (path) => JSON.stringify(meekoUrl(path))
	const write = async (file, source) => {
		const code = compile(source, `${directory}/${file}.meeko`)
			.code.replaceAll('from "@meekojs/meeko/internal"', `from ${runtime('internal.js')}`)
			.replaceAll('from "@meekojs/meeko"', `from ${runtime('index.js')}`)
			.replace(/from ["'](\.[^"']*)["']/g, (_, specifier) => relink(specifier, file))
		await writeFile(`${directory}/${file}.ts`, code)
	}
	for (const [name, source] of await sourcesWithImports(components)) await write(name, source)
	const imports = components.map((name) => `import * as UI${name} from "./${name}.meeko"`).join('; ')
	await write('Page', `<script lang="ts">${imports}</script><template>${template}</template>`)
	const page = await import(pathToFileURL(`${directory}/Page.ts`).href)
	return createRoot(() => {
		if (defaults) provide(uiDefaultsKey, defaults)
		return page.renderToString({}).replace(/<!--.*?-->/g, '')
	})
}

/** The classes of each element `tag` of the HTML, in order. */
const classesOf = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*?class="([^"]*)"`, 'g'))].map(([, value]) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').split(' '))

const input = await sheetRules('components/public/Input/style.css')
const textarea = await sheetRules('components/public/Textarea/style.css')
const fieldSize = await sheetRules('styles/shared/field-size.css')

/** The classes of a text field with these axes, in the order it writes them. */
const look = ({ variant = 'outline', color = 'neutral', size = 'md', radius = 'md', own = 'ui-input' } = {}) => ['ui-component', ...own.split(' '), 'ui-focus-ring', `ui-variant-${variant}`, `ui-tone-${color}`, `ui-size-${size}`, `ui-radius-${radius}`]

const treatments = ['outline', 'surface', 'soft', 'ghost']
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto']

test('without props UIInput and UITextarea are the field of always', async (context) => {
	const html = await render(context, '<UIInput name="q" /><UITextarea name="t" />')
	assert.deepEqual(classesOf(html, 'input')[0], look())
	assert.deepEqual(classesOf(html, 'textarea')[0], look({ own: 'ui-input ui-textarea' }))
	assert.ok(underApp(input) && underApp(textarea), 'a utility of the app wins over the field')
	const field = styleOf(input, '.ui-input')
	assert.equal(field['border-color'], 'var(--ui-border-strong)')
	assert.equal(field['line-height'], 'normal', 'a single-line field writes on the natural line of its font')
	assert.equal(styleOf(input, '.ui-input.ui-variant-outline.ui-tone-neutral')['background-color'], 'var(--ui-field)')
	assert.equal(styleOf(input, ".ui-input[aria-invalid='true']")['border-color'], 'var(--ui-invalid)')
	assert.equal(styleOf(input, ".ui-input:focus-visible:not([aria-invalid='true'])")['border-color'], 'var(--ui-focus)')
	assert.equal(styleOf(input, '.ui-input::placeholder').color, 'var(--ui-placeholder)')
	assert.equal(styleOf(input, '.ui-input:autofill')['--_elevation'], 'inset 0 0 0 100vmax var(--ui-autofill)')
	assert.equal(styleOf(input, '.ui-input:disabled').opacity, 'var(--ui-opacity-disabled)')
	const area = styleOf(textarea, '.ui-input.ui-textarea')
	assert.deepEqual(area, { resize: 'vertical', 'min-height': 'var(--ui-space-24)', 'line-height': 'var(--ui-line-height-snug)' })
})

test('the trigger of a select and of a combobox is the field of UIInput, with what a button adds', async (context) => {
	const html = await renderGroup(context, ['Popover', 'Select', 'Combobox'], `<UISelect bind:options="['a']" /><UICombobox size="lg" variant="soft" color="primary" radius="full" bind:options="['a']" />`)
	const [select, combobox] = classesOf(html, 'button')
	const open = (name, axes) => look(axes).toSpliced(3, 0, 'ui-focus-ring--open').concat(`ui-${name}__trigger`, 'ui-listbox__trigger')
	assert.deepEqual(select, open('select'))
	assert.deepEqual(combobox, open('combobox', { size: 'lg', variant: 'soft', color: 'primary', radius: 'full' }))
	// What the trigger adds never touches the box of the field: its height, padding, font, colors and border are those of its size and look.
	const added = (await sheetRules('styles/shared/listbox.css')).filter(({ selector }) => /^\.ui-input\.ui-listbox__trigger(:disabled)?$/.test(selector))
	assert.deepEqual([...new Set(added.flatMap(({ declarations }) => Object.keys(declarations)))].sort(), ['align-items', 'cursor', 'display', 'gap', 'justify-content', 'opacity', 'text-align'])
})

test('every pair of variant and color paints the background and the text of the catalog, on the border of the controls', async (context) => {
	const template = treatments.flatMap((variant) => colors.map((color) => `<UIInput variant="${variant}" color="${color}" />`)).join('')
	const html = await render(context, template)
	const rendered = classesOf(html, 'input')
	let index = 0
	for (const variant of treatments) for (const color of colors) assert.deepEqual(rendered[index++], look({ variant, color }), `${variant}/${color}`)
	assert.equal(styleOf(input, '.ui-input.ui-variant-outline')['background-color'], 'transparent')
	assert.equal(styleOf(input, '.ui-input.ui-variant-ghost')['background-color'], 'transparent')
	assert.equal(styleOf(input, '.ui-input.ui-variant-ghost')['border-color'], 'transparent', 'a ghost field has no box at rest')
	assert.equal(styleOf(input, '.ui-input.ui-tone-neutral').color, 'var(--ui-foreground)', 'a neutral field writes with the text of its context')
	assert.ok(!input.some(({ selector }) => selector.includes(':active')), 'a click does not flash the field')
	assert.doesNotMatch(html, /\s(?:variant|color)=/, 'the look is classes, not attributes')
})

test('a read-only field takes the panel background, shows the arrow and does not change under the pointer, whatever its variant', async (context) => {
	// The extra `[class]` puts it over every variant. It is the attribute, not `:read-only`, which a button (the trigger
	// of a select) and a disabled field also match.
	const plain = input.find(({ selector }) => selector === '.ui-input[class]:is([readonly]:not(:disabled), [data-readonly])')
	assert.deepEqual(plain.declarations, { cursor: 'default', 'background-color': 'var(--ui-panel)' })
	assert.ok(
		input.filter(({ media, selector }) => media && selector.includes(':hover.ui-')).every(({ selector }) => selector.includes('[readonly]')),
		'the pointer does not repaint it',
	)
	assert.ok(!input.some(({ selector }) => selector.includes(':read-only')))
	// The attribute reaches the element, and a disabled field keeps the cursor of disabled.
	const html = await render(context, '<UIInput readonly value="x" /><UITextarea readonly />')
	assert.match(html, /<input[^>]*\sreadonly(?:=""|[\s>/])/)
	assert.match(html, /<textarea[^>]*\sreadonly(?:=""|[\s>/])/)
	assert.equal(styleOf(input, '.ui-input:disabled').cursor, 'not-allowed')
})

test('size and radius are classes, and the button of reveal is as wide as the field of its size is tall', async (context) => {
	const html = await render(context, '<UIInput size="xs" radius="none" /><UIInput size="xl" radius="full" /><UIInput type="password" reveal size="lg" />')
	const [small, large, secret] = classesOf(html, 'input')
	assert.deepEqual(small, look({ size: 'xs', radius: 'none' }))
	assert.deepEqual(large, look({ size: 'xl', radius: 'full' }))
	assert.deepEqual(secret, look({ size: 'lg' }))
	assert.deepEqual(classesOf(html, 'span')[0], ['ui-input__box', 'ui-size-lg'], 'the button takes its height from the box')
	assert.ok(classesOf(html, 'button')[0].includes('ui-input__toggle'))
	assert.doesNotMatch(html, /\s(?:size|radius)=/)
})

test('xs and sm read the text of a field from tokens that a coarse pointer raises to the one of the other sizes', async (context) => {
	const css = await readFile(new URL('../src/app/styles/tokens.css', import.meta.url), 'utf8')
	const coarse = css.match(/@media \(pointer: coarse\) \{([\s\S]*?)\n\}/)[1]
	assert.match(css, /--ui-input-font-size-xs: var\(--ui-control-font-size-xs\)/)
	assert.match(css, /--ui-input-font-size-sm: var\(--ui-control-font-size-sm\)/)
	for (const name of ['--ui-input-font-size-xs', '--ui-input-font-size-sm']) assert.ok(coarse.includes(`${name}: var(--ui-input-font-size)`), `${name} follows the field in a coarse pointer`)
	const html = await render(context, '<UIInput size="sm" />')
	assert.ok(classesOf(html, 'input')[0].includes('ui-size-sm'))
	for (const size of ['xs', 'sm']) assert.equal(styleOf(fieldSize, `:where(.ui-input, .ui-input-group).ui-size-${size}`)['--_field-font'], `var(--ui-input-font-size-${size})`)
})

test('each size fits its line, padding and border in the height of its token, the one of a button of that size', () => {
	const field = { ...styleOf(fieldSize, ':where(.ui-input, .ui-input-group)'), ...styleOf(input, '.ui-input') }
	assert.deepEqual([field['min-height'], field.padding, field['font-size']], ['var(--_size-height)', 'var(--_field-pad) var(--_field-inset)', 'var(--_field-font)'])
	const sizeOf = (size) => ({ ...styleOf(fieldSize, ':where(.ui-input, .ui-input-group)'), ...(size === 'md' ? {} : styleOf(fieldSize, `:where(.ui-input, .ui-input-group).ui-size-${size}`)) })
	const pads = { xs: '0-5', sm: '0-5', md: '1-5', lg: '1-5', xl: '1-5' }
	for (const [size, pad] of Object.entries(pads)) assert.equal(sizeOf(size)['--_field-pad'], `var(--ui-space-${pad})`, size)
	assert.equal(sizeOf('lg')['--_field-font'], 'var(--ui-input-font-size)')
	assert.equal(sizeOf('xl')['--_field-font'], 'var(--ui-control-font-size-xl)')
	// With reveal, the button keeps the square of the size: the end padding is its height.
	assert.equal(styleOf(input, '.ui-input__box > .ui-input')['padding-inline-end'], 'var(--_size-height)')
})

test('the class of the instance goes after those of the field, whose sheet is under the utilities of the app', async (context) => {
	const html = await render(context, '<UIInput variant="surface" color="primary" class="bg-red-500 rounded-none ps-8 my-field" /><UITextarea class="min-h-40 bg-red-500" />')
	const [field] = classesOf(html, 'input')
	const [area] = classesOf(html, 'textarea')
	// The sheet is under the utilities of the app (`underApp`), so the class only has to reach the element.
	assert.deepEqual(field.slice(-4), ['bg-red-500', 'rounded-none', 'ps-8', 'my-field'])
	assert.deepEqual(area.slice(-2), ['min-h-40', 'bg-red-500'])
})

test('ui.defaults.input gives the base variant, color, size and radius, and the props of the instance win', async (context) => {
	const defaults = { input: { variant: 'soft', color: 'primary', size: 'sm', radius: 'full', class: 'app-field' } }
	validateDefaults(defaults)
	const html = await render(context, '<UIInput /><UIInput variant="outline" color="neutral" size="lg" radius="sm" class="mine" />', defaults)
	const [fromDefaults, own] = classesOf(html, 'input')
	assert.deepEqual(fromDefaults, [...look({ variant: 'soft', color: 'primary', size: 'sm', radius: 'full' }), 'app-field'])
	assert.deepEqual(own, [...look({ size: 'lg', radius: 'sm' }), 'app-field', 'mine'])
	assert.throws(() => validateDefaults({ input: { variant: 'solid' } }), /defaults\.input\.variant/)
	assert.throws(() => validateDefaults({ input: { appearance: { color: 'danger' } } }), /defaults\.input\.appearance/)
})

test('the removed appearance prop neither changes the look nor reaches the element', async (context) => {
	// The types reject it; without the types, it is a prop that UIInput does not declare, so it falls through.
	const html = await render(context, `<UIInput name="a" /><UIInput name="b" bind:appearance="{ variant: 'soft', color: 'danger', size: 'lg' }" />`)
	const [plain, legacy] = classesOf(html, 'input')
	assert.deepEqual(legacy, plain, 'appearance adds no class: the look is variant, color, size and radius')
})

test('a checked control, a thumb and a filled track read the accent of the context: inverted on a solid colored surface', async () => {
	const [choice, track, slider, stat] = await Promise.all(['styles/shared/choice.css', 'components/public/Switch/style.css', 'components/public/Slider/style.css', 'components/public/Stat/style.css'].map(sheetRules))
	const paint = (rules, selector) => styleOf(rules, selector)['background-color']
	assert.equal(paint(choice, '.ui-choice__input--box:checked'), 'var(--ui-accent-9)')
	assert.equal(paint(choice, '.ui-choice__input--box:checked::before'), 'var(--ui-accent-contrast)')
	assert.match(styleOf(choice, '.ui-choice__input--box').border, /var\(--ui-border-strong\)$/)
	assert.equal(paint(track, '.ui-switch__input'), 'var(--ui-control)')
	assert.equal(paint(track, '.ui-switch__input:checked'), 'var(--ui-accent-9)')
	assert.equal(paint(track, '.ui-switch__input:checked::before'), 'var(--ui-accent-contrast)')
	// The two engines draw the range with parts of their own.
	for (const thumb of ['-webkit-slider-thumb', '-moz-range-thumb']) assert.equal(paint(slider, `.ui-slider__input::${thumb}`), 'var(--ui-accent-contrast)', thumb)
	assert.match(styleOf(slider, '.ui-slider__input::-webkit-slider-runnable-track').background, /var\(--ui-accent-9\) var\(--slider-fill, 0%\), var\(--ui-border-strong\)/, 'the filled part of the track')
	assert.equal(paint(slider, '.ui-slider__input::-moz-range-progress'), 'var(--ui-accent-9)')
	assert.equal(paint(slider, '.ui-slider__input::-moz-range-track'), 'var(--ui-border-strong)')
	// The change of a stat keeps its meaning on any surface: the tone of its direction, not a color of the context.
	assert.equal(styleOf(stat, '.ui-stat__delta').color, 'var(--ui-foreground)', 'no change is the text')
	assert.equal(styleOf(stat, '.ui-stat__delta:is(.ui-tone-success, .ui-tone-danger)').color, 'var(--ui-tone-11)')
})

// A textarea takes the variant, color, size and radius of a field, and its size pads and writes as the same size of an input does.
test('UITextarea takes variant, color, size and radius as classes, with the padding and the text of the same size of an input', async (context) => {
	const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
	const html = await render(context, sizes.map((size) => `<UITextarea size="${size}" />`).join(''))
	const areas = classesOf(html, 'textarea')
	// The same classes as an input of that size, so the same padding and text; only the height is its own.
	sizes.forEach((size, index) => assert.deepEqual(areas[index], look({ size, own: 'ui-input ui-textarea' }), size))
	const [themed] = classesOf(await render(context, '<UITextarea variant="soft" color="danger" radius="full" />'), 'textarea')
	assert.deepEqual(themed, look({ variant: 'soft', color: 'danger', radius: 'full', own: 'ui-input ui-textarea' }))
	assert.doesNotMatch(html, /\s(?:variant|color|size|radius)=/, 'the look is classes, not attributes')
})

test('ui.defaults.textarea gives the base variant, color, size and radius, and the props of the instance win', async (context) => {
	const defaults = { textarea: { variant: 'soft', color: 'primary', size: 'sm', radius: 'full', class: 'app-area' } }
	validateDefaults(defaults)
	const html = await render(context, '<UITextarea /><UITextarea variant="outline" color="neutral" size="lg" radius="sm" class="mine" />', defaults)
	const [fromDefaults, own] = classesOf(html, 'textarea')
	const area = 'ui-input ui-textarea'
	assert.deepEqual(fromDefaults, [...look({ variant: 'soft', color: 'primary', size: 'sm', radius: 'full', own: area }), 'app-area'])
	assert.deepEqual(own, [...look({ size: 'lg', radius: 'sm', own: area }), 'app-area', 'mine'])
	assert.throws(() => validateDefaults({ textarea: { variant: 'solid' } }), /defaults\.textarea\.variant/)
})
