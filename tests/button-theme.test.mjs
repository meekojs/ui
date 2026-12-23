import { createRoot, provide } from '@meekojs/meeko'
import { compile } from '@meekojs/meeko/compiler'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { buttonTheme } from '../dist/app/components/Button/theme.js'
import { uiDefaultsKey } from '../dist/app/utils/defaults.js'
import { buttonClass, sizes } from '../dist/app/utils/look.js'
import { importMeeko, meekoUrl } from '../scripts/meeko-package.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'
import { readComponent, relink } from './helpers/ui-source.mjs'

const { routeKey } = await importMeeko('app/runtime/navigation.js')

const components = ['Button', 'Link']

/** Compiles UIButton and UILink and a page that uses them, and renders it in SSR with the given `ui.defaults`. */
async function render(context, template, defaults) {
	const parent = fileURLToPath(new URL('../.meeko/', import.meta.url))
	await mkdir(parent, { recursive: true })
	const directory = await mkdtemp(parent + 'button-theme-')
	context.after(() => rm(directory, { recursive: true, force: true }))
	const runtime = (path) => JSON.stringify(meekoUrl(path))
	const write = async (file, source) => {
		const code = compile(source, `${directory}/${file}.meeko`)
			.code.replaceAll('from "@meekojs/meeko/internal"', `from ${runtime('internal.js')}`)
			.replaceAll('from "@meekojs/meeko"', `from ${runtime('index.js')}`)
			.replace(/from ["'](\.[^"']*)["']/g, (_, specifier) => relink(specifier, file))
		await writeFile(`${directory}/${file}.ts`, code)
	}
	for (const name of components) await write(name, await readComponent(name))
	const imports = components.map((name) => `import * as UI${name} from "./${name}.meeko"`).join('; ')
	await write('Page', `<script lang="ts">${imports}</script><template>${template}</template>`)
	const page = await import(pathToFileURL(`${directory}/Page.ts`).href)
	return createRoot(() => {
		provide(routeKey, {})
		if (defaults) provide(uiDefaultsKey, defaults)
		return page.renderToString({}).replace(/<!--.*?-->/g, '')
	})
}

/** The classes of each <button> or <a> of the HTML, in order. */
const classesOf = (html) => [...html.matchAll(/<(?:button|a)\b[^>]*?class="([^"]*)"/g)].map(([, value]) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').split(' '))

const treatments = ['solid', 'soft', 'surface', 'outline', 'subtle', 'ghost', 'link']
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger']

const button = await sheetRules('components/Button/style.css')
const axes = await sheetRules('styles/shared/axes.css')
/** The classes of the look of a UIButton with these axes, in the order it writes them. */
const look = ({ variant = 'solid', color = 'primary', size = 'md', radius = 'md' } = {}) => [...buttonClass.split(' '), `ui-variant-${variant}`, `tone-${color}`, `ui-size-${size}`, `ui-radius-${radius}`]

test('without props UIButton is a solid primary button of size md and radius md, with its native states', async (context) => {
	const [classes] = classesOf(await render(context, '<UIButton>Guardar</UIButton>'))
	assert.deepEqual(classes, look())
	assert.equal(styleOf(axes, '.ui-variant-solid')['background-color'], 'var(--ui-tone-9)')
	assert.equal(axes.find(({ selector, media }) => media && selector === '.ui-interactive:not(:disabled):hover.ui-variant-solid').declarations['background-color'], 'var(--ui-tone-10)')
	// The native states: the focus indicator (a solid line and its halo), disabled and the spinner of aria-busy.
	const ring = await sheetRules('styles/shared/focus-ring.css')
	assert.match(styleOf(ring, '.ui-focus-ring:focus-visible').outline, /var\(--ui-focus\)$/)
	assert.match(styleOf(ring, '.ui-focus-ring:focus-visible')['--_halo'], /var\(--ui-focus-halo-spread\) var\(--ui-focus-halo-color\)$/)
	assert.equal(styleOf(button, '.ui-button:disabled').opacity, 'var(--ui-opacity-disabled)')
	assert.equal(styleOf(button, ".ui-button[aria-busy='true']").cursor, 'progress')
	assert.match(styleOf(button, ".ui-button[aria-busy='true']::before").animation, /^ui-spin /)
})

test('every pair of variant and color paints with the variant class on the tone of the color', async (context) => {
	const template = treatments.flatMap((variant) => colors.map((color) => `<UIButton variant="${variant}" color="${color}">x</UIButton>`)).join('')
	const rendered = classesOf(await render(context, template))
	let index = 0
	for (const variant of treatments) {
		assert.match(styleOf(axes, `.ui-variant-${variant}`).color, /^var\(--ui-tone-/, `${variant} reads the tone`)
		for (const color of colors) assert.deepEqual(rendered[index++], look({ variant, color }), `${variant}/${color}: one variant and one tone`)
	}
	// A neutral outline keeps the strong border of the controls of its context, for its contrast: a later layer than the hover.
	const neutral = button.find(({ selector }) => selector === '.ui-button.ui-variant-outline.tone-neutral')
	assert.equal(neutral.declarations['border-color'], 'var(--ui-border-strong)')
	assert.equal(neutral.layer, 'ui.components')
})

test('size, radius, width and elevation are classes, not attributes', async (context) => {
	const html = await render(context, '<UIButton variant="outline" color="danger" size="xl" radius="full" width="full" elevation="sm">A</UIButton><UIButton size="xs" radius="none">B</UIButton>')
	const [large, small] = classesOf(html)
	assert.deepEqual(large, [...look({ variant: 'outline', color: 'danger', size: 'xl', radius: 'full' }), 'ui-elevation-sm', 'ui-button--width-full'])
	assert.deepEqual(small, look({ size: 'xs', radius: 'none' }))
	for (const size of sizes) assert.equal(styleOf(axes, `.ui-size-${size}`)['--_size-height'], `var(--ui-control-height-${size})`, size)
	assert.equal(styleOf(button, '.ui-button')['min-height'], 'var(--_size-height)')
	assert.equal(styleOf(button, '.ui-button--width-full').width, '100%')
	assert.equal(styleOf(axes, '.ui-elevation-sm')['--_elevation'], 'var(--ui-shadow-sm)')
	assert.doesNotMatch(html, /\s(?:variant|color|size|radius|width|elevation)=/, 'the look is classes, not attributes')
})

test('the removed tone and shape neither change the look nor reach the element', async (context) => {
	// The types reject them (tests/types/button.ts); without the types, they are props that UIButton does not declare.
	const html = await render(context, '<UIButton>A</UIButton><UIButton tone="danger" shape="pill">B</UIButton>')
	const [plain, legacy] = classesOf(html)
	assert.deepEqual(legacy, plain, 'tone and shape add no class: the color is `color` and the radius is `radius`')
	assert.ok(!legacy.includes('tone-danger') && !legacy.includes('rounded-full'))
	assert.doesNotMatch(html, /\s(?:tone|shape)=/, 'nor are they attributes')
})

test('iconOnly is a square without padding, and loading keeps the focus and announces the spinner', async (context) => {
	const html = await render(context, '<UIButton iconOnly ariaLabel="Cerrar" size="sm" variant="ghost" color="neutral"><svg aria-hidden="true"></svg></UIButton><UIButton bind:loading="true">Guardando</UIButton>')
	const [icon, busy] = classesOf(html)
	assert.deepEqual(icon, [...look({ variant: 'ghost', color: 'neutral', size: 'sm' }), 'ui-button--icon'])
	assert.deepEqual(busy, look())
	const square = styleOf(button, '.ui-button--icon')
	assert.equal(square.padding, '0', 'the padding of the size goes')
	assert.equal(square['min-width'], 'var(--_size-height)')
	assert.equal(styleOf(button, '.ui-button--icon > svg').width, 'var(--ui-icon-size)')
	assert.equal(styleOf(button, ".ui-button--icon[aria-busy='true'] > *").display, 'none')
	assert.match(html, /<button[^>]*aria-label="Cerrar"/)
	assert.match(html, /<button[^>]*aria-busy="true"[^>]*aria-disabled="true"[^>]*>\s*Guardando/)
	assert.doesNotMatch(html.match(/<button[^>]*aria-busy[^>]*>/)[0], /\sdisabled(?=[\s=>])/, 'busy is not disabled: it keeps the focus')
})

test('the class of the instance is added to those of the component, and wins by its layer', async (context) => {
	const html = await render(context, '<UIButton class="rounded-none bg-red-500 px-6 my-action">A</UIButton><UILink href="/docs" class="text-control-lg">Docs</UILink>')
	const [own, link] = classesOf(html)
	assert.deepEqual(own, [...look(), 'rounded-none', 'bg-red-500', 'px-6', 'my-action'])
	assert.ok(underApp([...button, ...axes]), 'a utility of the app wins over the sheet')
	// UILink still paints with its recipe, merged with Tailwind Merge.
	assert.ok(link.includes('text-control-lg') && !link.includes('text-control-md'))
	assert.ok(link.includes('text-tone-contrast'), 'a font size does not remove a text color')
})

test('a font size or a line height of the instance wins over the line height of the sheet', async (context) => {
	const html = await render(context, '<UIButton class="text-sm">A</UIButton><UIButton class="text-sm leading-loose">B</UIButton><UILink href="/a" class="text-lg">C</UILink>')
	const [sized, spaced, link] = classesOf(html)
	assert.ok(sized.includes('text-sm'))
	assert.ok(spaced.includes('text-sm') && spaced.includes('leading-loose'))
	// Breaking in 3.0: `text-sm` also changes the line height, since that of the button is under the utilities.
	assert.equal(styleOf(button, '.ui-button')['line-height'], 'var(--ui-line-height-tight)')
	assert.ok(underApp(button))
	assert.ok(link.includes('text-lg') && link.includes('leading-tight'))
})

test('ui.defaults.button and ui.defaults.link give the base values, and the props of the instance win', async (context) => {
	const defaults = { button: { variant: 'outline', color: 'neutral', size: 'sm', radius: 'full', class: 'app-button' }, link: { variant: 'ghost', color: 'danger' } }
	const html = await render(context, '<UIButton>A</UIButton><UIButton variant="solid" color="success" radius="sm" class="mine">B</UIButton><UILink href="/a">C</UILink><UILink href="/b" color="info">D</UILink>', defaults)
	const [fromDefaults, own, link, ownLink] = classesOf(html)
	assert.deepEqual(fromDefaults, [...look({ variant: 'outline', color: 'neutral', size: 'sm', radius: 'full' }), 'app-button'])
	assert.deepEqual(own, [...look({ color: 'success', size: 'sm', radius: 'sm' }), 'app-button', 'mine'], 'the class of ui.defaults goes before that of the instance')
	assert.ok(link.includes('text-tone-11') && link.includes('tone-danger') && link.includes('bg-transparent'), 'a danger ghost of ui.defaults.link')
	assert.ok(ownLink.includes('tone-info') && !ownLink.includes('tone-danger'))
})

test('color="auto" paints with the accent of the surface the button is on: the tone-auto class, no color of its own', async (context) => {
	const [solid, ghost, defaults] = classesOf(await render(context, '<UIButton color="auto">A</UIButton><UIButton color="auto" variant="ghost">B</UIButton><UIButton>C</UIButton>', { button: { color: 'auto' } }))
	for (const classes of [solid, defaults]) assert.deepEqual(classes, look({ color: 'auto' }))
	assert.deepEqual(ghost, look({ variant: 'ghost', color: 'auto' }))
	// The variants read the tone, never a scale.
	for (const name of ['.ui-variant-solid', '.ui-variant-ghost']) assert.doesNotMatch(Object.values(styleOf(axes, name)).join(' '), /--ui-color-(?:primary|secondary|success|info|warning|danger)/, name)
	assert.equal(styleOf(axes, '.ui-interactive:not(:disabled):active.ui-variant-ghost')['background-color'], 'var(--ui-tone-4)')
	assert.equal(axes.find(({ selector, media }) => media && selector === '.ui-interactive:not(:disabled):hover.ui-variant-ghost').declarations['background-color'], 'var(--ui-tone-3)')
})

test('a button consumes the context: its focus, its control border and its pressed neutral read the colors of the surface', () => {
	const outline = buttonTheme({ variant: 'outline', color: 'neutral' }).split(' ')
	for (const name of ['focus-visible:outline-ui-focus', 'focus-visible:ring-ui-focus/25', 'border-ui-border-strong', 'focus-visible:not-disabled:border-ui-focus', 'aria-pressed:bg-ui-accent-soft', 'aria-pressed:text-ui-accent-text']) assert.ok(outline.includes(name), name)
	assert.ok(!outline.some((name) => /ui-surface/.test(name)), 'a button never declares a surface')
	const solid = buttonTheme({ color: 'success' }).split(' ')
	for (const name of ['aria-pressed:bg-tone-10', 'aria-pressed:text-tone-contrast-hover']) assert.ok(solid.includes(name), name)
	assert.ok(!solid.includes('aria-pressed:bg-ui-accent-soft'))
})
