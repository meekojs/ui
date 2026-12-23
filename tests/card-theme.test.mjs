import { createRoot, provide } from '@meekojs/meeko'
import { compile } from '@meekojs/meeko/compiler'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { cardTheme } from '../dist/app/components/Card/theme.js'
import { linkCardTheme } from '../dist/app/components/LinkCard/theme.js'
import { cardTheme as exported, linkCardTheme as exportedLink } from '../dist/app/theme/index.js'
import { uiDefaultsKey } from '../dist/app/utils/defaults.js'
import { importMeeko, meekoUrl } from '../scripts/meeko-package.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'
import { readComponent, relink } from './helpers/ui-source.mjs'

const { routeKey } = await importMeeko('app/runtime/navigation.js')

const components = ['Card', 'LinkCard']

/** Compiles UICard and UILinkCard and a page that uses them, and renders it in SSR with the given `ui.defaults`. */
async function render(context, template, defaults) {
	const parent = fileURLToPath(new URL('../.meeko/', import.meta.url))
	await mkdir(parent, { recursive: true })
	const directory = await mkdtemp(parent + 'card-theme-')
	context.after(() => rm(directory, { recursive: true, force: true }))
	const runtime = (path) => JSON.stringify(meekoUrl(path))
	const write = async (file, source) => {
		const code = compile(source, `${directory}/${file}.meeko`)
			.code.replaceAll('from "@meekojs/meeko/internal"', `from ${runtime('internal.js')}`)
			.replaceAll('from "@meekojs/meeko"', `from ${runtime('index.js')}`)
			.replace(/from ["'](\.[^"']*)["']/g, (_, specifier) => relink(specifier, file))
		await writeFile(`${directory}/${file}.ts`, code)
	}
	for (const name of components) {
		const source = await readComponent(name)
		// useId is an auto-import of the app; this compilation has no app, so it imports it.
		await write(name, source.includes('useId()') && !/import \{[^}]*\buseId\b/.test(source) ? source.replace(/(<script[^>]*>)/, '$1\nimport { useId } from "@meekojs/meeko"') : source)
	}
	const imports = components.map((name) => `import * as UI${name} from "./${name}.meeko"`).join('; ')
	await write('Page', `<script lang="ts">${imports}</script><template>${template}</template>`)
	const page = await import(pathToFileURL(`${directory}/Page.ts`).href)
	return createRoot(() => {
		provide(routeKey, {})
		if (defaults) provide(uiDefaultsKey, defaults)
		return page.renderToString({}).replace(/<!--.*?-->/g, '')
	})
}

const decode = (value) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<').split(' ')
/** The classes of every element that opens with `tag`, in order. */
const classesOf = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*?class="([^"]*)"`, 'g'))].map(([, value]) => decode(value))
/** The classes of each card: its <section>, the <p> of its description and its body. */
const cardsOf = (html) => {
	const bodies = [...html.matchAll(/<\/header>\s*<div class="([^"]*)"/g)].map(([, value]) => decode(value))
	return classesOf(html, 'section').map((base, index) => ({ base, description: classesOf(html, 'p')[index], body: bodies[index] }))
}

const treatments = ['surface', 'outline', 'soft', 'subtle', 'solid', 'glass', 'plain']
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger']
const card = (props = '') => `<UICard title="T" description="D"${props}>Body</UICard>`

test('@meekojs/ui/theme exports the card recipes', () => {
	assert.equal(exported, cardTheme)
	assert.equal(exportedLink, linkCardTheme)
})

const card_ = await sheetRules('components/Card/style.css')
const linkCard = await sheetRules('components/LinkCard/style.css')
const custom = await sheetRules('styles/shared/custom-surface.css')

/** The selector of a neutral card or link card that reads the colors of its context. */
const neutral = (name) => `.${name}.tone-neutral:is(.ui-variant-surface, .ui-variant-soft, .ui-variant-outline, .ui-variant-subtle, .ui-variant-glass)`
const surfaces = (classes) => classes.filter((name) => /^ui-(?:surface|paint|context)/.test(name))
const root = ({ variant = 'surface', color = 'neutral', radius = 'lg' } = {}) => ['ui-component', 'ui-card', 'ui-prose-block', `ui-variant-${variant}`, `tone-${color}`, `ui-radius-${radius}`]

test('without props UICard is the surface of before: a neutral surface with the surface, border and text of the context, radius lg and padding md', async (context) => {
	const [{ base }] = cardsOf(await render(context, card()))
	assert.deepEqual(base, [...root(), 'ui-surface-neutral', 'ui-card--padding-md'], 'no shadow and no pointer states by default')
	assert.ok(underApp(card_) && underApp(linkCard), 'a utility or a rule of the app wins')
	assert.equal(styleOf(card_, neutral('ui-card')).color, 'var(--ui-foreground)')
	assert.equal(styleOf(card_, `${neutral('ui-card')} > .ui-card__header > .ui-card__description`).color, 'var(--ui-foreground-muted)')
	assert.deepEqual(styleOf(card_, '.ui-card.tone-neutral.ui-variant-surface'), { 'border-color': 'var(--ui-border)', 'background-color': 'var(--ui-surface)' })
	assert.equal(styleOf(card_, '.ui-card--padding-md')['--card-padding'], 'var(--ui-card-padding, var(--ui-space-5))')
})

test('every pair of variant and color paints the root with the catalog, without the pointer states', async (context) => {
	const template = treatments.flatMap((variant) => colors.map((color) => card(` variant="${variant}" color="${color}"`))).join('')
	const html = await render(context, template)
	const rendered = cardsOf(html)
	assert.equal(rendered.length, treatments.length * colors.length)
	let index = 0
	for (const variant of treatments) {
		for (const color of colors) {
			const { base, body } = rendered[index++]
			assert.deepEqual(base.slice(0, 6), root({ variant, color }), `${variant}/${color}: the classes of its look`)
			assert.ok(!base.includes('ui-interactive'), `${variant}/${color}: no pointer states`)
			// The treatments that paint a background are a surface for the content: the root paints with its tone and the
			// body declares the context (the root cannot read the accent of its parent and declare it at once). A neutral
			// filled one is the neutral context, on the root.
			const family = { solid: 'solid', soft: 'soft', subtle: 'subtle', surface: 'subtle' }[variant]
			const isNeutral = family && color === 'neutral' && variant !== 'solid'
			assert.deepEqual(surfaces(base), isNeutral ? ['ui-surface-neutral'] : family ? [`ui-paint-${family}`] : [], `${variant}/${color}: its paint`)
			assert.deepEqual(body, ['ui-card__body', ...(family && !isNeutral ? [`ui-context-${family}`] : [])], `${variant}/${color}: the context of its content`)
		}
	}
	assert.doesNotMatch(html, /<section[^>]*\s(?:variant|color|radius|elevation|appearance)=/, 'the look is classes, not attributes')
})

test('solid keeps the text of its contrast readable, and soft neutral is the hovered control of before', async (context) => {
	const [solid, soft] = cardsOf(await render(context, card(' variant="solid" color="primary"') + card(' variant="soft"')))
	for (const name of ['tone-primary', 'ui-paint-solid', 'ui-variant-solid']) assert.ok(solid.base.includes(name), name)
	assert.ok(solid.body.includes('ui-context-solid'), 'the body declares the context of the solid')
	assert.equal(styleOf(card_, '.ui-card.ui-variant-solid :where(p, li):not([class])').color, 'inherit')
	assert.ok(soft.base.includes('ui-surface-neutral') && soft.base.includes('ui-variant-soft'))
	assert.equal(styleOf(card_, '.ui-card.tone-neutral.ui-variant-soft')['background-color'], 'var(--ui-control-hover)')
})

test('glass paints with the alpha gray whatever its color, and plain has no border color', async (context) => {
	const rendered = cardsOf(await render(context, colors.map((color) => card(` variant="glass" color="${color}"`)).join('')))
	for (const [index, { base }] of rendered.entries()) {
		assert.ok(base.includes('ui-variant-glass'), colors[index])
		assert.deepEqual(surfaces(base), [], 'the glass replaces the surface, and is not one')
	}
	assert.equal(styleOf(card_, '.ui-card.ui-variant-plain')['border-color'], 'transparent')
})

test('radius, elevation, padding and density reach the root', async (context) => {
	const [round, flat, dense] = cardsOf(await render(context, card(' radius="full" elevation="md" padding="lg"') + card(' radius="none" elevation="none"') + card(' density="compact"')))
	for (const name of ['ui-radius-full', 'ui-elevation-md', 'ui-card--padding-lg']) assert.ok(round.base.includes(name), name)
	assert.ok(!round.base.includes('ui-radius-lg'))
	for (const name of ['ui-radius-none', 'ui-elevation-none']) assert.ok(flat.base.includes(name), name)
	assert.ok(dense.base.includes('ui-card--padding-sm'))
})

test('the class of the instance goes after those of the card, whose sheet loses to it', async (context) => {
	const [{ base }] = cardsOf(await render(context, card(' class="rounded-none bg-red-500 my-card" elevation="sm"')))
	assert.deepEqual(base.slice(-3), ['rounded-none', 'bg-red-500', 'my-card'])
	assert.ok(underApp(card_))
})

test('ui.defaults.card gives the base values of the look, and the props of the instance win', async (context) => {
	const defaults = { card: { variant: 'soft', color: 'primary', radius: 'xl', elevation: 'sm', class: 'app-card' } }
	const html = await render(context, card() + card(' variant="outline" color="success" radius="sm" elevation="none" class="mine"'), defaults)
	const [fromDefaults, own] = cardsOf(html)
	for (const name of ['ui-variant-soft', 'tone-primary', 'ui-radius-xl', 'ui-elevation-sm', 'ui-paint-soft', 'app-card']) assert.ok(fromDefaults.base.includes(name), name)
	for (const name of ['ui-variant-outline', 'tone-success', 'ui-radius-sm', 'ui-elevation-none', 'app-card', 'mine']) assert.ok(own.base.includes(name), name)
	for (const name of ['ui-variant-soft', 'tone-primary', 'ui-radius-xl', 'ui-elevation-sm']) assert.ok(!own.base.includes(name), `${name}: the prop wins`)
	assert.ok(own.base.indexOf('app-card') < own.base.indexOf('mine'), 'the class of ui.defaults goes before that of the instance')
})

test('UILinkCard keeps the look of before by default, with the pointer states, and takes variant, color, radius and elevation', async (context) => {
	const html = await render(context, '<UILinkCard href="/a" title="A" description="Da" /><UILinkCard href="/b" title="B" description="Db" variant="soft" color="primary" radius="md" elevation="lg" class="rounded-none mine" />')
	const [plain, tinted] = classesOf(html, 'a')
	assert.deepEqual(plain, ['ui-component', 'ui-link-card', 'ui-interactive', 'ui-focus-ring', 'ui-variant-surface', 'tone-neutral', 'ui-radius-lg', 'ui-surface-neutral'])
	assert.equal(styleOf(linkCard, '.ui-link-card').padding, 'var(--ui-link-card-padding, var(--ui-space-4))')
	assert.equal(styleOf(linkCard, `${neutral('ui-link-card')} > .ui-link-card__description`).color, 'var(--ui-foreground-muted)')
	const hover = linkCard.find(({ selector, media }) => media && selector === '.ui-link-card.tone-neutral.ui-variant-surface:hover')
	assert.deepEqual(hover.declarations, { 'border-color': 'var(--ui-border-strong)', 'background-color': 'var(--ui-control-hover)' })
	for (const name of ['ui-variant-soft', 'tone-primary', 'ui-radius-md', 'ui-elevation-lg', 'rounded-none', 'mine']) assert.ok(tinted.includes(name), name)
	// A colored link card paints its root and declares the context inside it: its focus ring reads the context of its parent.
	assert.deepEqual(surfaces(tinted), ['ui-paint-soft'], 'the root of a colored link card only paints')
	assert.ok(classesOf(html, 'strong')[1].includes('ui-context-soft') && classesOf(html, 'span')[1].includes('ui-context-soft'), 'its title and its description declare the context')
	assert.doesNotMatch(html, /ui-link-card__content/, 'without content, no box for it')
	const content = await render(context, '<UILinkCard href="/c" title="C" variant="solid" color="auto"><em>Más</em></UILinkCard>')
	assert.match(content, /<div class="ui-link-card__content ui-context-solid"[^>]*><em>Más<\/em><\/div>/, 'its free content is in a box that declares the context')
	assert.equal(styleOf(linkCard, '.ui-link-card__content').display, 'contents', 'without layout')
	const [fromDefaults] = classesOf(await render(context, '<UILinkCard href="/a" title="A" />', { linkCard: { variant: 'outline', color: 'danger', radius: 'full' } }), 'a')
	for (const name of ['ui-variant-outline', 'tone-danger', 'ui-radius-full', 'ui-interactive']) assert.ok(fromDefaults.includes(name), name)
})

test('surface paints a card of any color: a solid of the custom tone, whatever the treatment and the color', async (context) => {
	const html = await render(context, card(' surface="#7c3aed" variant="soft" color="primary" style="margin: 0"') + card(' surface="oklch(70% 0.1 200)"') + card(' variant="solid" color="auto"') + card(' variant="surface" color="auto"'))
	const [soft, plain, auto, autoSubtle] = cardsOf(html)
	for (const name of ['ui-variant-solid', 'tone-custom', 'ui-custom-paint', 'ui-paint-solid']) assert.ok(soft.base.includes(name), name)
	for (const name of ['tone-primary', 'ui-surface', 'ui-paint-soft', 'ui-variant-soft']) assert.ok(!soft.base.includes(name), `${name} gives way to the custom surface`)
	assert.equal(styleOf(custom, '.ui-custom-paint')['--ui-tone-source'], 'var(--ui-surface-source)')
	assert.ok(soft.body.includes('ui-context-solid'), 'its content is on a solid')
	assert.ok(plain.base.includes('tone-custom') && plain.base.includes('ui-paint-solid') && !plain.base.includes('ui-surface-neutral') && !plain.base.includes('tone-neutral'))
	const styles = [...html.matchAll(/<section[^>]*?style="([^"]*)"/g)].map(([, value]) => value)
	assert.deepEqual(styles, ['--ui-surface-source: #7c3aed; margin: 0', '--ui-surface-source: oklch(70% 0.1 200)'], 'the source goes before the style of the instance, and only with surface')
	// color="auto" is a tone too: a card of the accent of its parent surface. Its root reads that accent and paints with
	// it, and declares nothing of the context, which its body declares: on one element both would be a cycle.
	assert.ok(auto.base.includes('tone-auto') && auto.base.includes('ui-paint-solid') && !auto.base.some((name) => name.startsWith('ui-surface')))
	assert.ok(auto.body.includes('ui-context-solid') && !auto.body.some((name) => name.startsWith('tone-')))
	assert.ok(autoSubtle.base.includes('ui-paint-subtle') && autoSubtle.body.includes('ui-context-subtle'))
	const link = classesOf(await render(context, '<UILinkCard href="/pro" title="Pro" surface="#7c3aed" variant="outline" color="danger" />'), 'a')[0]
	for (const name of ['ui-variant-solid', 'tone-custom', 'ui-paint-solid', 'ui-interactive']) assert.ok(link.includes(name), name)
	assert.ok(!link.includes('tone-danger') && !link.includes('ui-variant-outline'), 'a link card with surface is a solid of that color')
	assert.match(await render(context, '<UILinkCard href="/pro" title="Pro" surface="#7c3aed" />'), /<a[^>]*style="--ui-tone-source: #7c3aed"/)
})

test('UICard title is an h2, or the heading of headingLevel, and the card stays named by it', async (context) => {
	for (const [props, tag] of [
		['', 'h2'],
		[' bind:headingLevel="3"', 'h3'],
		[' bind:headingLevel="6"', 'h6'],
	]) {
		const html = await render(context, card(props))
		const [, id] = html.match(new RegExp(`<${tag}\\b[^>]*\\sid="([^"]+)"`)) ?? []
		assert.ok(id, `${props || 'default'}: the title is an ${tag}`)
		assert.match(html, new RegExp(`<section[^>]*aria-labelledby="${id}"`))
	}
})
