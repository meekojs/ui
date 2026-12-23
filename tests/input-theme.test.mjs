import { createRoot, provide } from '@meekojs/meeko'
import { compile } from '@meekojs/meeko/compiler'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { checkboxTheme } from '../dist/app/components/Checkbox/theme.js'
import { comboboxTheme } from '../dist/app/components/Combobox/theme.js'
import { dateRangeTheme } from '../dist/app/components/DateRange/theme.js'
import { fieldTheme } from '../dist/app/components/Field/theme.js'
import { inputControlTheme, inputRevealTheme, inputTheme } from '../dist/app/components/Input/theme.js'
import { radioGroupTheme } from '../dist/app/components/RadioGroup/theme.js'
import { segmentedControlTheme } from '../dist/app/components/SegmentedControl/theme.js'
import { selectTheme } from '../dist/app/components/Select/theme.js'
import { skeletonTheme } from '../dist/app/components/Skeleton/theme.js'
import { sliderTheme } from '../dist/app/components/Slider/theme.js'
import { statTheme } from '../dist/app/components/Stat/theme.js'
import { switchTheme } from '../dist/app/components/Switch/theme.js'
import { textareaTheme } from '../dist/app/components/Textarea/theme.js'
import { themeToggleTheme } from '../dist/app/components/ThemeToggle/theme.js'
import { variants as catalog } from '../dist/app/theme/base/variants.js'
import { uiDefaultsKey } from '../dist/app/utils/defaults.js'
import { validateDefaults } from '../dist/defaults.js'
import { markdownEditorTheme } from '../dist/editor/components/MarkdownEditor/theme.js'
import { meekoUrl } from '../scripts/meeko-package.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'
import { readComponent, relink } from './helpers/ui-source.mjs'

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
	await write('Icon', await readComponent('Icon'))
	for (const name of components) await write(name, await readComponent(name))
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

const input = await sheetRules('components/Input/style.css')
const textarea = await sheetRules('components/Textarea/style.css')
const fieldSize = await sheetRules('styles/shared/field-size.css')

/** The classes of a text field with these axes, in the order it writes them. */
const look = ({ variant = 'outline', color = 'neutral', size = 'md', radius = 'md', own = 'ui-input' } = {}) => ['ui-component', ...own.split(' '), 'ui-focus-ring', `ui-variant-${variant}`, `tone-${color}`, `ui-size-${size}`, `ui-radius-${radius}`]

const sorted = (classes) => [...new Set(typeof classes === 'string' ? classes.split(' ') : classes)].sort()

/**
 * A read-only field, which only the attribute of the element marks: not `:read-only`, which also matches a button (the
 * trigger of a select) and a disabled field. Its background is the panel of its context (`--ui-panel`, step 2 of the
 * neutral scale, whose contrast with the text is the one tokens.test.mjs checks for `--ui-color-surface`), the same under
 * the pointer, and it shows the arrow, not the I-beam.
 */
const readOnly = ['[&[readonly]:not(:disabled)]:cursor-default', '[&[readonly]:not(:disabled)]:bg-ui-panel', '[&[readonly]:not(:disabled):hover]:bg-ui-panel']

/**
 * The classes of the field before the migration to `inputTheme`: the look a field without props must keep. New are
 * `ease-[ease]`, the easing of CSS, which the transition had by default before Tailwind's came back, and the background,
 * the one of the page and not the gray of the controls. The colors read the context (`--ui-border-strong`, `--ui-field`, `--ui-foreground`, `--ui-focus`…), which on the
 * page are the semantic tokens of before (`--ui-color-control-border`, `--ui-color-field`, `--ui-color-text`,
 * `--ui-color-ring`…): the same colors, that also follow a colored surface.
 */
const before = {
	structure: [
		'box-border block w-full ps-3 py-1.5',
		// Invalid, the border of an invalid control of its context: danger, or the text on a solid surface.
		'border-(length:--ui-border-width) aria-[invalid=true]:border-ui-invalid',
		'font-sans text-(length:--ui-input-font-size) leading-snug font-regular',
		'transition-[background-color] duration-(--ui-duration-fast) ease-[ease] motion-reduce:transition-none motion-reduce:duration-0',
		// The focus indicator: a solid line of the focus color (3:1) and its halo at 25 % around it.
		'focus-visible:outline-(length:--ui-focus-ring-width) focus-visible:outline-ui-focus focus-visible:outline-offset-(--ui-focus-ring-offset) focus-visible:outline-solid focus-visible:ring-(length:--ui-focus-halo-spread) focus-visible:ring-ui-focus/25',
		// The focus turns the border the solid color of the ring, as in Nuxt UI.
		'focus-visible:not-aria-[invalid=true]:border-ui-focus',
		// The autofill of the browser: the field takes the tint of the theme and its text.
		'autofill:shadow-[inset_0_0_0_100vmax_var(--ui-autofill)] autofill:[-webkit-text-fill-color:var(--ui-foreground)] autofill:caret-ui-foreground',
		'rounded-md border-solid border-ui-border-strong bg-ui-field not-disabled:hover:bg-ui-field-hover text-ui-foreground placeholder:text-ui-placeholder',
	].join(' '),
	disabled: 'disabled:cursor-not-allowed disabled:opacity-(--ui-opacity-disabled)',
	readOnly: readOnly.join(' '),
}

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
	assert.equal(styleOf(input, '.ui-input.ui-variant-outline.tone-neutral')['background-color'], 'var(--ui-field)')
	assert.equal(styleOf(input, ".ui-input[aria-invalid='true']")['border-color'], 'var(--ui-invalid)')
	assert.equal(styleOf(input, ".ui-input:focus-visible:not([aria-invalid='true'])")['border-color'], 'var(--ui-focus)')
	assert.equal(styleOf(input, '.ui-input::placeholder').color, 'var(--ui-placeholder)')
	assert.equal(styleOf(input, '.ui-input:autofill')['--_elevation'], 'inset 0 0 0 100vmax var(--ui-autofill)')
	assert.equal(styleOf(input, '.ui-input:disabled').opacity, 'var(--ui-opacity-disabled)')
	const area = styleOf(textarea, '.ui-input.ui-textarea')
	assert.deepEqual(area, { resize: 'vertical', 'min-height': 'var(--ui-space-24)', 'line-height': 'var(--ui-line-height-snug)' })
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
	assert.equal(styleOf(input, '.ui-input.tone-neutral').color, 'var(--ui-foreground)', 'a neutral field writes with the text of its context')
	assert.ok(!input.some(({ selector }) => selector.includes(':active')), 'a click does not flash the field')
	assert.doesNotMatch(html, /\s(?:variant|color)=/, 'the look is classes, not attributes')
})

test('a read-only field takes the panel background, shows the arrow and does not change under the pointer, whatever its variant', async (context) => {
	for (const variant of treatments) {
		for (const color of ['neutral', 'primary']) {
			const classes = inputTheme({ variant, color }).split(' ')
			for (const name of readOnly) assert.ok(classes.includes(name), `${variant}/${color}: ${name}`)
		}
	}
	for (const [name, classes] of Object.entries({ textarea: textareaTheme(), 'trigger of a select': inputControlTheme() })) for (const wanted of readOnly) assert.ok(classes.split(' ').includes(wanted), `${name}: ${wanted}`)
	const plain = input.find(({ selector }) => selector === '.ui-input[class]:is([readonly]:not(:disabled), [data-readonly])')
	assert.deepEqual(plain.declarations, { cursor: 'default', 'background-color': 'var(--ui-panel)' })
	assert.ok(input.filter(({ media, selector }) => media && selector.includes(':hover.ui-')).every(({ selector }) => selector.includes('[readonly]')), 'the pointer does not repaint it')
	// It is the attribute, not `:read-only`, which a button (the trigger of a select) and a disabled field also match.
	assert.ok(
		!inputTheme()
			.split(' ')
			.some((name) => name.includes('read-only:')),
	)
	// The attribute reaches the element, and a disabled field keeps the cursor of disabled.
	const html = await render(context, '<UIInput readonly value="x" /><UITextarea readonly />')
	assert.match(html, /<input[^>]*\sreadonly(?:=""|[\s>/])/)
	assert.match(html, /<textarea[^>]*\sreadonly(?:=""|[\s>/])/)
	assert.ok(inputTheme().split(' ').includes('disabled:cursor-not-allowed'))
})

test('every pair of variant and color has exactly one resting background, transparent when the catalog gives none', () => {
	for (const variant of treatments) {
		for (const color of colors) {
			const classes = inputTheme({ variant, color }).split(' ')
			const label = `${variant}/${color}`
			const resting = classes.filter((name) => /^bg-/.test(name))
			assert.equal(resting.length, 1, `${label}: one resting background in ${classes.join(' ')}`)
			if (variant === 'outline' && color === 'neutral') assert.deepEqual(resting, ['bg-ui-field'], label)
			else if (variant === 'outline' || variant === 'ghost') assert.deepEqual(resting, ['bg-transparent'], label)
			else assert.notEqual(resting[0], 'bg-transparent', label)
		}
	}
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
	assert.ok(!inputTheme({ size: 'xs' }).includes('text-control-xs') && !inputTheme({ size: 'sm' }).includes('text-control-sm'))
	// The class of the consumer still wins over the font size of the size, and the size keeps the rest.
	const merged = inputTheme({ size: 'xs', class: 'text-lg' }).split(' ')
	assert.ok(merged.includes('text-lg') && !merged.some((name) => name.startsWith('text-(length:')), merged.join(' '))
	const html = await render(context, '<UIInput size="sm" />')
	assert.ok(classesOf(html, 'input')[0].includes('ui-size-sm'))
	for (const size of ['xs', 'sm']) assert.equal(styleOf(fieldSize, `:where(.ui-input, .ui-input-group).ui-size-${size}`)['--_field-font'], `var(--ui-input-font-size-${size})`)
})

test('each size fits its line, padding and border in the height of its token, the one of a button of that size', () => {
	// The vertical padding and the font of each size; md is the field of always (checked class by class above).
	const expected = {
		xs: ['min-h-(--ui-control-height-xs)', 'py-0.5', 'text-(length:--ui-input-font-size-xs)'],
		sm: ['min-h-(--ui-control-height-sm)', 'py-0.5', 'text-(length:--ui-input-font-size-sm)'],
		md: ['min-h-(--ui-control-height-md)', 'py-1.5', 'text-(length:--ui-input-font-size)'],
		lg: ['min-h-(--ui-control-height-lg)', 'py-1.5', 'text-(length:--ui-input-font-size)'],
		xl: ['min-h-(--ui-control-height-xl)', 'py-1.5', 'text-control-xl'],
	}
	const vertical = (name) => /^(?:min-h|h|py|pt|pb)-|^text-(?:control|\(length)/.test(name)
	for (const [size, classes] of Object.entries(expected)) {
		const field = inputTheme({ size }).split(' ')
		assert.deepEqual(sorted(field.filter(vertical)), sorted(classes), size)
		assert.ok(field.includes('leading-[normal]') && !field.includes('leading-snug'), `${size}: the line of the font, centered between the borders`)
		// With reveal, the button keeps the square of the size: the end padding is its height.
		const secret = inputTheme({ size, reveal: true }).split(' ')
		assert.deepEqual(sorted(secret.filter(vertical)), sorted(classes), `${size} with reveal`)
		assert.ok(secret.includes(`pe-(--ui-control-height-${size})`), `${size}: room for the button of reveal`)
	}
	// The trigger of a select or a combobox does not take a size, and a textarea starts at `md`: they keep the structure of always.
	for (const classes of [textareaTheme(), inputControlTheme(), inputControlTheme({ clearable: true })]) {
		const list = classes.split(' ')
		assert.ok(list.includes('py-1.5') && list.includes('text-(length:--ui-input-font-size)') && !list.includes('py-0.5'), classes)
	}
	// A box of several lines keeps the leading of running text and starts at the top.
	for (const classes of [textareaTheme({ size: 'lg' }), inputControlTheme({ multiline: true })]) assert.ok(classes.split(' ').includes('leading-snug') && !classes.includes('leading-[normal]'), classes)
})

test('the class of the instance is merged with Tailwind Merge and wins over the recipe of each form control', async (context) => {
	const html = await render(context, '<UIInput variant="surface" color="primary" class="bg-red-500 rounded-none ps-8 my-field" /><UITextarea class="min-h-40 bg-red-500" />')
	const [field] = classesOf(html, 'input')
	const [area] = classesOf(html, 'textarea')
	// The sheet is under the utilities of the app (`underApp`), so the class only has to reach the element.
	assert.deepEqual(field.slice(-4), ['bg-red-500', 'rounded-none', 'ps-8', 'my-field'])
	assert.deepEqual(area.slice(-2), ['min-h-40', 'bg-red-500'])
	// The recipes with slots merge the class of each slot too.
	const slotted = [
		[checkboxTheme().input({ class: 'size-6' }), 'size-6', 'size-4'],
		[switchTheme().input({ class: 'bg-red-500' }), 'bg-red-500', 'bg-ui-control'],
		[radioGroupTheme().options({ class: 'gap-6' }), 'gap-6', 'gap-2'],
		[segmentedControlTheme().options({ class: 'rounded-none' }), 'rounded-none', 'rounded-lg'],
		[fieldTheme().label({ class: 'text-lg' }), 'text-lg', 'text-sm/[inherit]'],
		[sliderTheme().base({ class: 'gap-4' }), 'gap-4', 'gap-2'],
		[selectTheme().clear({ class: 'rounded-none' }), 'rounded-none', 'rounded-md'],
		[comboboxTheme().chip({ class: 'rounded-sm' }), 'rounded-sm', 'rounded-full'],
		[markdownEditorTheme().surface({ class: 'rounded-none' }), 'rounded-none', 'rounded-lg'],
	]
	for (const [classes, wins, loses] of slotted) {
		const list = classes.split(' ')
		assert.ok(list.includes(wins) && !list.includes(loses), `${wins} over ${loses}: ${classes}`)
	}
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

test('the controls paint with the colors of their context, and none of the utilities of the old palette is left', () => {
	const slots = (recipe, props) => Object.values(recipe(props)).flatMap((slot) => (typeof slot === 'function' ? slot().split(' ') : []))
	const all = [
		...inputTheme().split(' '),
		...inputControlTheme().split(' '),
		...textareaTheme().split(' '),
		...inputRevealTheme().toggle().split(' '),
		...slots(checkboxTheme),
		...slots(switchTheme),
		...slots(radioGroupTheme),
		...slots(radioGroupTheme, { layout: 'segmented' }),
		...slots(segmentedControlTheme),
		...slots(sliderTheme),
		...slots(dateRangeTheme),
		...slots(themeToggleTheme),
		...slots(themeToggleTheme, { mode: 'select' }),
		...slots(fieldTheme),
		...slots(skeletonTheme),
		...slots(statTheme, { color: 'success' }),
		...slots(statTheme, { color: 'danger' }),
		...slots(markdownEditorTheme),
	]
	const old = /^(?:[a-z-]+:)*(?:\[[^\]]+\]:)?(?:text|bg|border|outline|accent)-(?:text|text-soft|border|border-strong|control-border|control|control-hover|control-active|surface|surface-raised|bg|primary|primary-soft|primary-soft-hover|primary-border|primary-text|primary-contrast|ring|(?:success|danger|warning|info)-(?:text|soft|\d+))(?:\/\d+)?$/
	assert.deepEqual(
		all.filter((name) => old.test(name) || name.includes('--ui-focus-ring-color') || name.includes('--ui-color-')),
		[],
	)
	// A checked control, the thumb and the filled track read the accent of the context: inverted on a solid colored surface.
	const checkbox = checkboxTheme().input().split(' ')
	for (const name of ['checked:bg-ui-accent', 'checked:before:bg-ui-accent-foreground', 'checked:border-ui-accent', 'border-ui-border-strong']) assert.ok(checkbox.includes(name), name)
	const track = switchTheme().input().split(' ')
	for (const name of ['checked:bg-ui-accent', 'checked:border-ui-accent', 'checked:before:bg-ui-accent-foreground', 'before:bg-ui-muted', 'bg-ui-control']) assert.ok(track.includes(name), name)
	// The checked segment is filled with the accent (by the track where the fill slides, by itself elsewhere), without a frame, and has an outline under forced colors. The others
	// are muted, and all of them take the radius of the track.
	const segment = radioGroupTheme({ layout: 'segmented' }).option().split(' ')
	for (const name of ['text-ui-muted', 'rounded-[inherit]', 'not-supports-[anchor-name:--ui-segment-current]:has-checked:bg-ui-accent', 'has-checked:text-ui-accent-foreground', 'forced-colors:has-checked:outline-solid', 'has-focus-visible:outline-ui-focus']) assert.ok(segment.includes(name), name)
	assert.ok(!segmentedControlTheme().option().split(' ').includes('text-ui-foreground'))
	const segments = radioGroupTheme({ layout: 'segmented' }).options().split(' ')
	for (const name of ['border-transparent', 'has-aria-invalid:border-ui-invalid', 'before:bg-ui-accent']) assert.ok(segments.includes(name), name)
	const range = sliderTheme().input()
	for (const name of ['accent-ui-accent', '[&::-webkit-slider-thumb]:bg-ui-accent-foreground', '[&::-moz-range-progress]:bg-ui-accent', '[&::-moz-range-track]:bg-ui-border-strong', 'focus-visible:outline-ui-focus', 'focus-visible:ring-ui-focus/25']) assert.ok(range.includes(name), name)
	assert.ok(range.includes('var(--ui-accent-9)_var(--slider-fill,0%),var(--ui-border-strong)'), 'the filled part of the track')
	// The change of a stat keeps its meaning on any surface: the tone of its direction, not a color of the context.
	assert.ok(statTheme({ color: 'success' }).delta().includes('tone-success') && statTheme({ color: 'danger' }).delta().includes('tone-danger'))
	assert.ok(statTheme().delta().includes('text-ui-foreground'), 'no change is the text')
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
