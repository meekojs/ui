import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, renderGroup, tag, tags, wrapperOf } from './helpers/group-render.mjs'
import { sheetRules, styleAt, styleOf } from './helpers/ui-sheets.mjs'

/** Renders <UILayoutDashboard> with `attributes` and the zones of `zones`, in SSR. */
const render = (context, attributes = '', zones = '', defaults) => renderGroup(context, ['LayoutDashboard'], `<UILayoutDashboard ${attributes}>${zones}<p>Body</p></UILayoutDashboard>`, { defaults })

/** The zone of the content, which holds the box with its width. */
const zoneOf = (html) => wrapperOf(html, wrapperOf(html, '<p>Body</p>'))

const header = '<snippet name="header"><strong>Panel</strong></snippet>'
const sidebar = '<snippet name="sidebar"><nav>Menu</nav></snippet>'
const subheader = '<snippet name="subheader"><nav>Tabs</nav></snippet>'

test('UILayoutDashboard: the content comes after the sidebar and the top bar', async (context) => {
	const html = await render(context, 'lang="es" data-shell="app"', sidebar + header)
	const order = ['Saltar al contenido', '<nav>Menu</nav>', '<strong>Panel</strong>', '<p>Body</p>'].map((text) => html.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`the zones keep their order: ${order}`,
	)
	// The sidebar is a child of the row, without a wrapper; the other attributes reach the root.
	assert.ok(html.indexOf('<nav>Menu</nav>') < html.indexOf('<header'))
	assert.equal(attribute(tag(html, /^<div\b/), 'data-shell'), 'app')
})

test('UILayoutDashboard: the header snippet paints a sticky <header> and without it or a sidebarId there is none', async (context) => {
	const html = await render(context, '', header)
	const bar = tag(html, /^<header\b/)
	assert.ok(classes(bar).includes('ui-layout-dashboard__header'))
	const stuck = styleOf(await sheetRules('components/public/Layout/Dashboard/style.css'), '.ui-layout-dashboard__header')
	assert.deepEqual([stuck.position, stuck['inset-block-start']], ['sticky', '0'])
	assert.ok(!classes(bar).includes('ui-menu-only'), 'with content, the bar is also shown on a wide screen')
	assert.match(html, /<header[^>]*>\s*<strong>Panel<\/strong>\s*<\/header>/)
	assert.equal(tags(await render(context), /^<header\b/).length, 0)
})

test('UILayoutDashboard: sidebarId paints the button of the drawer, only for narrow screens', async (context) => {
	const html = await render(context, 'sidebarId="menu"')
	const button = tag(html, /^<button\b/)
	assert.equal(attribute(button, 'command'), 'show-modal')
	assert.equal(attribute(button, 'commandfor'), 'menu-drawer')
	assert.equal(attribute(button, 'aria-label'), 'Abrir la barra lateral')
	assert.ok(classes(button).includes('ui-menu-only'))
	assert.equal(styleAt(await sheetRules('styles/shared/shell-bar.css'), '(width >= 54rem)', '.ui-menu-only').display, 'none')
	// Without the header snippet the bar exists only for that button.
	assert.ok(classes(tag(html, /^<header\b/)).includes('ui-menu-only'))
	const named = await render(context, 'sidebarId="menu" menuLabel="Menú"', header)
	assert.equal(attribute(tag(named, /^<button\b/), 'aria-label'), 'Menú')
	assert.ok(!classes(tag(named, /^<header\b/)).includes('ui-menu-only'))
})

test('UILayoutDashboard: the subheader snippet is a full-width row under the title row, inside the sticky bar', async (context) => {
	const html = await render(context, 'sidebarId="menu"', header + subheader)
	const bar = /<header\b[\s\S]*?<\/header>/.exec(html)[0]
	assert.equal(tags(html, /^<header\b/).length, 1)
	assert.ok(classes(tag(bar, /^<header\b/)).includes('ui-layout-dashboard__header--stacked'))
	const order = ['<button', '<strong>Panel</strong>', 'Tabs'].map((text) => bar.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`the menu button and the title come first: ${order}`,
	)
	assert.ok(classes(wrapperOf(bar, '<nav>Tabs</nav>')).includes('ui-layout-dashboard__subheader'))
	const rules = await sheetRules('components/public/Layout/Dashboard/style.css')
	assert.equal(styleOf(rules, '.ui-layout-dashboard__header--stacked')['flex-wrap'], 'wrap')
	assert.equal(styleOf(rules, '.ui-layout-dashboard__subheader')['flex-basis'], '100%', 'the row takes the whole width')
	assert.ok(classes(tag(bar, /^<button\b/)).includes('ui-menu-only'), 'the menu button stays in the first row')
	assert.ok(!classes(tag(bar, /^<header\b/)).includes('ui-menu-only'))
	// Without the header snippet the bar still exists, and on a wide screen too, because it has content.
	const alone = await render(context, '', subheader)
	assert.match(alone, /<header[^>]*>[\s\S]*Tabs[\s\S]*<\/header>/)
	assert.ok(!classes(tag(alone, /^<header\b/)).includes('ui-menu-only'))
	const onlyMenu = await render(context, 'sidebarId="menu"', subheader)
	assert.ok(!classes(tag(onlyMenu, /^<header\b/)).includes('ui-menu-only'))
	// Without it the bar does not wrap.
	assert.ok(!classes(tag(await render(context, '', header), /^<header\b/)).includes('ui-layout-dashboard__header--stacked'))
})

test('UILayoutDashboard: scroll chooses what scrolls', async (context) => {
	for (const [attributes, scrolls] of [
		['', false],
		['scroll="main"', true],
	]) {
		const root = classes(tag(await render(context, attributes), /^<div\b/))
		assert.ok(root.includes(`ui-layout-dashboard--scroll-${scrolls ? 'main' : 'page'}`), attributes)
		assert.equal(root.includes('ui-window-shell'), scrolls, attributes)
	}
	const rules = await sheetRules('components/public/Layout/Dashboard/style.css')
	assert.equal(styleOf(rules, '.ui-layout-dashboard--scroll-page')['min-height'], 'var(--ui-viewport-height)')
	assert.equal(styleOf(rules, '.ui-layout-dashboard--scroll-main > .ui-layout-dashboard__column > .ui-layout-dashboard__main')['overflow-y'], 'auto')
})

test('UILayoutDashboard: width, gutter and flush shape the content', async (context) => {
	for (const [attributes, width, gutter, flush] of [
		// The content is as wide as the window by default.
		['', 'full', 'md', false],
		['width="lg" gutter="lg"', 'lg', 'lg', false],
		['flush', 'full', 'none', true],
	]) {
		const html = await render(context, attributes)
		const content = classes(wrapperOf(html, '<p>Body</p>'))
		assert.ok(content.includes(`ui-container--width-${width}`), `${attributes}: width`)
		assert.ok(content.includes(`ui-container--gutter-${gutter}`), `${attributes}: gutter`)
		assert.equal(classes(tag(html, /^<div\b/)).includes('ui-layout-dashboard--flush'), flush, attributes)
	}
	const rules = await sheetRules('components/public/Layout/Dashboard/style.css')
	assert.equal(styleOf(rules, '.ui-layout-dashboard__content')['padding-block'], 'var(--ui-space-8) var(--ui-space-12)')
	const filled = styleOf(rules, '.ui-layout-dashboard--flush > .ui-layout-dashboard__column > .ui-layout-dashboard__main > .ui-layout-dashboard__content')
	// A screen that fills the height does not grow over <main>.
	assert.deepEqual([filled.flex, filled['min-height'], filled['padding-block']], ['1', '0', '0'])
})

test('UILayoutDashboard: the top bar takes the side margin of the content', async (context) => {
	for (const [attributes, gutter] of [
		['', 'md'],
		['gutter="sm"', 'sm'],
		['gutter="lg" width="lg"', 'lg'],
		['gutter="lg" flush', 'lg'],
		// Without a margin for the content, the controls of the bar still keep off the edge.
		['gutter="none"', 'md'],
	]) {
		const bar = classes(tag(await render(context, attributes, header), /^<header\b/))
		assert.ok(bar.includes(`ui-container--gutter-${gutter}`), attributes)
	}
	assert.equal(styleOf(await sheetRules('components/public/Layout/Dashboard/style.css'), '.ui-layout-dashboard__header')['padding-inline'], 'var(--ui-container-padding)')
})

test('UILayoutDashboard: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { layoutDashboard: { class: 'app-shell', ui: { main: 'app-main', header: 'app-header' } } }
	const html = await render(context, 'class="mine" bind:ui="{ main: \'my-main\', column: \'my-column\' }"', header, defaults)
	const root = classes(tag(html, /^<div\b/))
	assert.ok(root.includes('app-shell') && root.includes('mine') && root.indexOf('app-shell') < root.indexOf('mine'))
	assert.ok(classes(zoneOf(html)).includes('app-main') && classes(zoneOf(html)).includes('my-main'))
	assert.ok(classes(tag(html, /my-column/)).includes('ui-layout-dashboard__column'))
	assert.ok(classes(tag(html, /^<header\b/)).includes('app-header'))
})

test('UILayoutDashboard `sidebar` paints the sidebar and ties the button of the top bar to its drawer', async (context) => {
	const html = await render(context, `bind:sidebar="{ label: 'Principal', groups: [{ items: [{ label: 'Inicio', href: '/' }] }], user: { name: 'Ana Pérez' } }"`, header)
	const drawer = attribute(tag(html, /^<dialog\b/), 'id')
	const button = tag(/<header\b[\s\S]*?<\/header>/.exec(html)[0], /^<button\b/)
	assert.equal(attribute(button, 'commandfor'), drawer)
	assert.equal(tags(html, /command="show-modal"/).length, 1, 'the sidebar leaves its own button to the top bar')
	assert.ok(html.includes('Ana Pérez') && html.indexOf('Inicio') < html.indexOf('<p>Body</p>'))
})

test('UILayoutDashboard: the sidebar snippet wins over the `sidebar` prop', async (context) => {
	const html = await render(context, `bind:sidebar="{ label: 'De la prop' }"`, sidebar)
	assert.ok(html.includes('<nav>Menu</nav>') && !html.includes('De la prop'))
})

test('UILayoutDashboard: only with scroll="main" is the zone of the content the one that the router scrolls', async (context) => {
	const marked = (html) => tags(html, /\bdata-meeko-scroll\b/).length
	const main = await render(context, 'scroll="main"')
	assert.equal(attribute(zoneOf(main), 'data-meeko-scroll'), '')
	assert.deepEqual([marked(main), marked(await render(context))], [1, 0])
})

test('UILayoutDashboard: align="start" keeps a content with a width at the start of the column; center, the default, centers it, and ui.defaults sets it', async (context) => {
	const starts = async (attributes, defaults) => classes(wrapperOf(await render(context, attributes, '', defaults), '<p>Body</p>')).includes('ui-layout-dashboard__content--align-start')
	assert.equal(await starts('width="lg"'), false)
	for (const [attributes, defaults] of [
		['width="lg" align="start"', undefined],
		['width="lg"', { layoutDashboard: { align: 'start' } }],
	])
		assert.equal(await starts(attributes, defaults), true, attributes)
	assert.equal(await starts('width="lg" align="center"', { layoutDashboard: { align: 'start' } }), false, 'the instance wins')
	// Without its automatic margins the container stays at the start, with its width.
	assert.equal(styleOf(await sheetRules('components/public/Layout/Dashboard/style.css'), '.ui-layout-dashboard__content--align-start')['margin-inline'], '0')
	assert.throws(() => validateDefaults({ layoutDashboard: { align: 'end' } }), /invalid defaults\.layoutDashboard\.align/)
})
