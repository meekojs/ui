import assert from 'node:assert/strict'
import test from 'node:test'

import { renderGroup } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const components = ['Alert', 'Empty', 'Popover', 'Tooltip', 'Menu']

/** Renders in SSR a page that uses the real components. */
const render = (context, template) => renderGroup(context, components, template)

const decode = (value) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<').split(' ')
/** The classes of every element that opens with `name`, in order. */
const classesOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*?class="([^"]*)"`, 'g'))].map(([, value]) => decode(value))
/** The opening tag of every element of the page with `name`. */
const openings = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([value]) => value)
const surfacesOf = (list) => list.filter((name) => /^ui-surface(?:-|$)/.test(name))
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto']

test('an alert with a background is the surface of its treatment, painted on the root and declared inside it; an outline one is none', async (context) => {
	const marks = (list) => list.filter((name) => /^ui-(?:surface|paint|context)/.test(name))
	const pairs = Object.entries({ solid: 'solid', soft: 'soft', surface: 'subtle', outline: undefined }).flatMap(([variant, family]) => colors.map((color) => ({ variant, color, family })))
	const alerts = await render(context, pairs.map(({ variant, color }) => `<UIAlert title="A" variant="${variant}" color="${color}" />`).join(''))
	const roots = classesOf(alerts, 'section')
	const contents = [...alerts.matchAll(/class="(ui-notice__content[^"]*)"/g)].map(([, value]) => decode(value))
	pairs.forEach(({ variant, color, family }, index) => {
		const neutral = color === 'neutral' && variant === 'soft'
		assert.deepEqual(marks(roots[index]), neutral ? ['ui-surface-neutral'] : family ? [`ui-paint-${family}`] : [], `${variant}/${color}: the root`)
		assert.deepEqual(marks(contents[index]), family && !neutral ? [`ui-context-${family}`] : [], `${variant}/${color}: the content`)
		assert.ok(roots[index].includes(`ui-tone-${color}`), `${variant}/${color}: its tone`)
	})
	const dismiss = (await sheetRules('styles/shared/notice.css')).find(({ selector }) => selector === '.ui-notice__dismiss:hover')
	assert.equal(dismiss.declarations['background-color'], 'var(--_dismiss-hover, var(--ui-hover))', 'the close button reads the context')
})

test('UIAlert takes color="auto" and surface, which replaces the tone, the surface and the background of the treatment', async (context) => {
	const html = await render(context, '<UIAlert color="auto" variant="solid" title="A" /><UIAlert surface="#7c3aed" color="danger" title="B" style="margin: 0" /><UIAlert title="C" />')
	const [auto, custom, plain] = classesOf(html, 'section')
	// The root of `auto` reads the accent of its parent and paints with it; its content declares the context.
	assert.ok(auto.includes('ui-tone-auto') && auto.includes('ui-paint-solid') && auto.includes('ui-variant-solid') && !auto.some((name) => name.startsWith('ui-surface')))
	assert.match(html, /<div class="[^"]*\bui-context-solid\b[^"]*"><div class="[^"]*"><p class="[^"]*">A<\/p>/, 'the content of the auto alert declares the context')
	for (const name of ['ui-tone-custom', 'ui-custom-paint', 'ui-paint-solid', 'ui-variant-solid']) assert.ok(custom.includes(name), name)
	// The source of the custom tone is the color of the instance.
	assert.equal(styleOf(await sheetRules('styles/shared/custom-surface.css'), '.ui-custom-paint')['--ui-tone-source'], 'var(--ui-surface-source)')
	// One tone only: the custom one replaces that of `color`.
	for (const name of ['ui-tone-danger', 'ui-surface', 'ui-paint-soft', 'ui-variant-soft']) assert.ok(!custom.includes(name), `${name} gives way to the custom surface`)
	assert.ok(plain.includes('ui-surface-neutral') && plain.includes('ui-tone-neutral'))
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
	const sheet = await sheetRules('components/public/Alert/style.css')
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
	assert.match(styleOf(await sheetRules('components/public/Empty/style.css'), '.ui-empty--layout-panel').border, /var\(--ui-border\)$/)
	assert.deepEqual(surfacesOf(inline), [], 'inline reads the context of its parent')
	assert.ok(custom.includes('ui-surface') && custom.includes('ui-custom-surface') && !custom.includes('ui-surface-neutral'))
	assert.match(html, /<div[^>]*style="--ui-surface-source: oklch\(70% 0\.1 200\)"/)
})

test('the content of a popover is a raised surface, and surface replaces it in UIPopover, UITooltip and UIMenu', async (context) => {
	const panel = styleOf(await sheetRules('components/public/Popover/style.css'), '.ui-popover')
	assert.deepEqual([panel['background-color'], panel.color, panel['border-color']], ['var(--ui-surface)', 'var(--ui-foreground)', 'var(--ui-border)'])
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

test('a modal, a drawer, a palette and a suggestion are raised surfaces; a table is a neutral one', async (context) => {
	const html = await renderGroup(context, ['Modal', 'Drawer', 'CommandPalette'], '<UIModal title="T" /><UIDrawer title="T" /><UICommandPalette bind:results="[]" />')
	const dialogs = classesOf(html, 'dialog')
	assert.equal(dialogs.length, 3)
	for (const names of dialogs) assert.deepEqual(surfacesOf(names), ['ui-surface-raised'], names.join(' '))

	const [dialog, drawer, palette, modal] = await Promise.all(['styles/shared/dialog.css', 'components/public/Drawer/style.css', 'components/public/CommandPalette/style.css', 'components/public/Modal/style.css'].map(sheetRules))
	for (const [name, rules, selector] of [
		['modal and palette', dialog, '.ui-dialog'],
		['drawer', drawer, '.ui-drawer'],
	]) {
		const style = styleOf(rules, selector)
		assert.deepEqual([style['background-color'], style.color], ['var(--ui-surface)', 'var(--ui-foreground)'], name)
	}

	const table = await renderGroup(context, ['Table'], `<UITable caption="T" bind:columns="[{ key: 'a', label: 'A' }]" bind:rows="[{ a: '1' }]" rowKey="a" />`)
	assert.deepEqual(surfacesOf(classesOf(table, 'table')[0]), ['ui-surface-neutral'])
	assert.equal((await sheetRules('components/public/Table/style.css')).find(({ selector }) => selector === '.ui-table__body-row:hover').declarations['background-color'], 'var(--ui-hover)')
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
	assert.equal(styleOf(await sheetRules('components/public/LocaleSwitcher/style.css'), '.ui-locale-switcher__link[aria-current]')['background-color'], 'var(--ui-active)')
	assert.equal(styleOf(await sheetRules('components/public/Hint/style.css'), '.ui-hint').color, 'var(--ui-foreground-muted)')
})
