import assert from 'node:assert/strict'
import test from 'node:test'

import { alertTheme } from '../dist/app/components/Alert/theme.js'
import { emptyTheme } from '../dist/app/components/Empty/theme.js'
import { hintTheme } from '../dist/app/components/Hint/theme.js'
import { localeSuggestionTheme } from '../dist/app/components/LocaleSuggestion/theme.js'
import { localeSwitcherTheme } from '../dist/app/components/LocaleSwitcher/theme.js'
import { menuTheme } from '../dist/app/components/Menu/theme.js'
import { popoverTheme } from '../dist/app/components/Popover/theme.js'
import { tableTheme } from '../dist/app/components/Table/theme.js'
import { toastTheme } from '../dist/app/components/Toast/theme.js'
import { renderGroup } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const components = ['Alert', 'Empty', 'Popover', 'Tooltip', 'Menu']

/** Renders in SSR a page that uses the real components. */
const render = (context, template) => renderGroup(context, components, template)

const decode = (value) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<').split(' ')
const classes = (value) => value.split(' ')
/** The classes of every element that opens with `name`, in order. */
const classesOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*?class="([^"]*)"`, 'g'))].map(([, value]) => decode(value))
/** The opening tag of every element of the page with `name`. */
const openings = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([value]) => value)
const surfacesOf = (list) => list.filter((name) => /^ui-surface(?:-|$)/.test(name))
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto']

test('an alert and a toast with a background are the surface of their treatment, painted on the root and declared inside it; an outline one is none', () => {
	const marks = (list) => list.filter((name) => /^ui-(?:surface|paint|context)/.test(name))
	for (const [recipe, neutral, slots] of [
		[alertTheme, 'ui-surface-neutral', ['icon', 'content', 'dismiss']],
		[toastTheme, 'ui-surface-raised', ['content', 'dismiss']],
	]) {
		for (const color of colors) {
			const family = { solid: 'solid', soft: color === 'neutral' ? null : 'soft', surface: 'subtle', outline: null }
			for (const [variant, painted] of Object.entries(family)) {
				const recipeOf = recipe({ variant, color })
				const base = classes(recipeOf.base())
				const own = variant === 'soft' && color === 'neutral' ? [neutral] : painted ? [`ui-paint-${painted}`] : []
				assert.deepEqual(marks(base), own, `${variant}/${color}: the root`)
				for (const slot of slots) assert.deepEqual(marks(classes(recipeOf[slot]())), painted ? [`ui-context-${painted}`] : [], `${variant}/${color}: ${slot}`)
				assert.ok(base.includes(`tone-${color}`), `${variant}/${color}: its tone`)
			}
		}
	}
	const neutral = classes(toastTheme().base())
	for (const name of ['ui-surface-raised', 'border-ui-border', 'bg-ui-surface', 'text-ui-foreground']) assert.ok(neutral.includes(name), name)
	assert.ok(!neutral.includes('border-tone-7') && !neutral.includes('ui-surface-soft'), 'the neutral soft message is the raised surface')
	for (const recipe of [alertTheme, toastTheme]) {
		const dismiss = classes(recipe({ variant: 'soft' }).dismiss())
		assert.ok(dismiss.includes('hover:bg-ui-hover') && !dismiss.includes('hover:bg-control-hover') && !dismiss.includes('hover:text-text'), 'the close button reads the context')
		assert.ok(classes(recipe({ variant: 'solid', color: 'danger' }).dismiss()).includes('hover:bg-gray-a4'), 'on a solid it keeps its contrast')
	}
})

test('UIAlert takes color="auto" and surface, which replaces the tone, the surface and the background of the treatment', async (context) => {
	const html = await render(context, '<UIAlert color="auto" variant="solid" title="A" /><UIAlert surface="#7c3aed" color="danger" title="B" style="margin: 0" /><UIAlert title="C" />')
	const [auto, custom, plain] = classesOf(html, 'section')
	// The root of `auto` reads the accent of its parent and paints with it; its content declares the context.
	assert.ok(auto.includes('tone-auto') && auto.includes('ui-paint-solid') && auto.includes('ui-variant-solid') && !auto.some((name) => name.startsWith('ui-surface')))
	assert.match(html, /<div class="[^"]*\bui-context-solid\b[^"]*"><div class="[^"]*"><p class="[^"]*">A<\/p>/, 'the content of the auto alert declares the context')
	for (const name of ['tone-custom', 'ui-custom-paint', 'ui-paint-solid', 'ui-variant-solid']) assert.ok(custom.includes(name), name)
	// The source of the custom tone is the color of the instance.
	assert.equal(styleOf(await sheetRules('styles/shared/custom-surface.css'), '.ui-custom-paint')['--ui-tone-source'], 'var(--ui-surface-source)')
	// One tone only: the custom one replaces that of `color`.
	for (const name of ['tone-danger', 'ui-surface', 'ui-paint-soft', 'ui-variant-soft']) assert.ok(!custom.includes(name), `${name} gives way to the custom surface`)
	assert.ok(plain.includes('ui-surface-neutral') && plain.includes('tone-neutral'))
	assert.deepEqual(
		openings(html, 'section').map((value) => /style="([^"]*)"/.exec(value)?.[1]),
		[undefined, '--ui-surface-source: #7c3aed; margin: 0', undefined],
		'the source goes before the style of the instance, and only with surface',
	)
})

test('UIAlert layout="banner" is a strip with only its bottom border and a container, as wide as the page, around its content; "box" has no container', async (context) => {
	const html = await render(context, '<UIAlert layout="banner" color="info" title="A" dismiss /><UIAlert title="B" />')
	const [banner, box] = classesOf(html, 'section')
	assert.ok(banner.includes('ui-alert--layout-banner') && !box.includes('ui-alert--layout-banner'))
	const sheet = await sheetRules('components/Alert/style.css')
	const strip = styleOf(sheet, '.ui-alert--layout-banner')
	assert.deepEqual([strip['border-width'], strip['border-radius'], strip.padding], ['0 0 var(--ui-border-width)', '0', '0'])
	assert.equal(styleOf(sheet, '.ui-alert__container').display, 'contents', 'a box has no container')
	const container = styleOf(sheet, '.ui-alert--layout-banner > .ui-alert__container')
	assert.equal(container['max-width'], 'var(--ui-container-size)')
	assert.match(container.padding, /var\(--ui-container-padding\)$/)
	const [first, second] = html.split('</section>')
	const content = /<section[^>]*>\s*<div class="ui-alert__container">/.exec(first)
	assert.ok(content && first.indexOf('<button') > content.index, 'the close button is in the container too')
	assert.ok(second.includes('ui-alert__container'))
})

test('UIEmpty is a neutral surface as a panel, paints nothing inline, and takes surface in both', async (context) => {
	const html = await render(context, '<UIEmpty title="A" layout="panel" /><UIEmpty title="B" /><UIEmpty title="C" surface="oklch(70% 0.1 200)" />')
	const [panel, inline, custom] = classesOf(html, 'div')
	assert.ok(panel.includes('ui-surface-neutral') && panel.includes('ui-empty--layout-panel'))
	assert.match(styleOf(await sheetRules('components/Empty/style.css'), '.ui-empty--layout-panel').border, /var\(--ui-border\)$/)
	assert.deepEqual(surfacesOf(inline), [], 'inline reads the context of its parent')
	assert.ok(custom.includes('ui-surface') && custom.includes('ui-custom-surface') && !custom.includes('ui-surface-neutral'))
	assert.match(html, /<div[^>]*style="--ui-surface-source: oklch\(70% 0\.1 200\)"/)
	for (const layout of ['inline', 'panel']) assert.ok(!/text-text|bg-surface|border-border/.test(emptyTheme({ layout }).base()), layout)
})

test('the content of a popover is a raised surface, and surface replaces it in UIPopover, UITooltip and UIMenu', async (context) => {
	for (const role of ['none', 'menu', 'dialog', 'tooltip']) {
		const base = classes(popoverTheme({ role }))
		for (const name of ['ui-surface-raised', 'bg-ui-surface', 'text-ui-foreground', 'border-ui-border']) assert.ok(base.includes(name), `${role}: ${name}`)
	}
	const html = await render(context, '<UIPopover><snippet name="trigger">A</snippet>x</UIPopover><UIPopover surface="#7c3aed"><snippet name="trigger">B</snippet>y</UIPopover><UITooltip text="t" surface="#7c3aed"><snippet name="trigger">C</snippet></UITooltip><UIMenu surface="#7c3aed" triggerLabel="M" bind:items="[{ label: \'a\' }, { label: \'b\', color: \'auto\' }]" />')
	const contents = openings(html, 'span').filter((value) => /data-meeko-popover(?!-)/.test(value))
	assert.equal(contents.length, 4)
	const [plain, ...custom] = contents
	assert.ok(decode(/class="([^"]*)"/.exec(plain)[1]).includes('ui-surface-raised') && !/style=/.test(plain))
	for (const value of custom) {
		const names = decode(/class="([^"]*)"/.exec(value)[1])
		assert.ok(names.includes('ui-surface') && !names.includes('ui-surface-raised'), value)
		assert.match(value, /style="--ui-surface-source: #7c3aed"/)
	}
})

test('the items of a menu: danger and auto are a tone with its steps, neutral reads the context', () => {
	const danger = classes(menuTheme().item({ color: 'danger' }))
	for (const name of ['tone-danger', 'text-tone-11', 'not-aria-disabled:hover:bg-tone-3', 'not-aria-disabled:focus:bg-tone-3']) assert.ok(danger.includes(name), name)
	const auto = classes(menuTheme().item({ color: 'auto' }))
	assert.ok(auto.includes('tone-auto') && auto.includes('text-tone-11'))
	assert.ok(!classes(menuTheme().item()).some((name) => name.startsWith('tone-') || name.startsWith('text-')))
	assert.ok(classes(menuTheme().separator()).includes('bg-ui-border') && classes(menuTheme().shortcut()).includes('text-ui-muted'))
})

test('a modal, a drawer, a palette and a suggestion are raised surfaces; a table is a neutral one', async (context) => {
	const html = await renderGroup(context, ['Modal', 'Drawer', 'CommandPalette'], '<UIModal title="T" /><UIDrawer title="T" /><UICommandPalette bind:results="[]" />')
	const dialogs = classesOf(html, 'dialog')
	assert.equal(dialogs.length, 3)
	for (const names of dialogs) assert.deepEqual(surfacesOf(names), ['ui-surface-raised'], names.join(' '))

	const [dialog, drawer, palette, modal] = await Promise.all(['styles/shared/dialog.css', 'components/Drawer/style.css', 'components/CommandPalette/style.css', 'components/Modal/style.css'].map(sheetRules))
	for (const [name, rules, selector] of [
		['modal and palette', dialog, '.ui-dialog'],
		['drawer', drawer, '.ui-drawer'],
	]) {
		const style = styleOf(rules, selector)
		assert.deepEqual([style['background-color'], style.color], ['var(--ui-surface)', 'var(--ui-foreground)'], name)
	}

	const suggestion = classes(localeSuggestionTheme().base())
	assert.deepEqual(surfacesOf(suggestion), ['ui-surface-raised'], 'suggestion')
	for (const token of ['bg-ui-surface', 'text-ui-foreground']) assert.ok(suggestion.includes(token), `suggestion: ${token}`)
	assert.deepEqual(surfacesOf(classes(tableTheme().table())), ['ui-surface-neutral'])
	assert.ok(classes(tableTheme().table()).includes('bg-ui-surface') && classes(tableTheme().bodyRow()).includes('hover:bg-ui-hover'))
	// The close buttons and the rows read the context, and the options mark the active one with the ring of the context.
	assert.equal(
		styleOf(
			modal.filter((rule) => rule.media?.includes('hover')).map(({ media, ...rule }) => rule),
			'.ui-modal__close:hover',
		)['background-color'],
		'var(--ui-active)',
	)
	assert.equal(
		styleOf(
			drawer.filter((rule) => rule.media?.includes('hover')).map(({ media, ...rule }) => rule),
			'.ui-drawer__close:hover',
		)['background-color'],
		'var(--ui-hover)',
	)
	assert.equal(styleOf(palette, ".ui-command-palette__row[aria-selected='true']")['box-shadow'], 'var(--ui-option-active-ring)')
	assert.equal(styleOf(palette, '.ui-command-palette mark')['background-color'], 'var(--ui-accent-3)')
	assert.ok(classes(localeSwitcherTheme().link()).includes('[&[aria-current]]:bg-ui-active') && classes(localeSwitcherTheme().base()).includes('border-ui-border'))
	assert.ok(classes(hintTheme().base()).includes('text-ui-muted'))
})

test('the recipes of the batch keep no utility of the colors that the context replaced', () => {
	const old = /(?:^|:)(?:text-text(?:-soft)?|border-border(?:-strong)?|border-control-border|bg-control(?:-hover|-active)?|bg-surface(?:-raised)?|bg-bg(?:-subtle)?|text-primary-text|bg-primary-soft|border-primary|bg-border|outline-ring|outline-\(color:--ui-focus-ring-color\))$/
	const recipes = { alertTheme: alertTheme(), toastTheme: toastTheme(), menuTheme: menuTheme(), tableTheme: tableTheme(), emptyTheme: emptyTheme({ layout: 'panel' }), localeSuggestionTheme: localeSuggestionTheme(), localeSwitcherTheme: localeSwitcherTheme(), hintTheme: hintTheme() }
	for (const [name, slots] of Object.entries(recipes)) {
		for (const slot of Object.values(slots)) for (const token of String(slot()).split(' ')) assert.ok(!old.test(token), `${name}: ${token}`)
	}
	for (const token of popoverTheme().split(' ')) assert.ok(!old.test(token), `popoverTheme: ${token}`)
})
