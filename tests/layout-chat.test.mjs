import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tag, tags, wrapperOf } from './helpers/group-render.mjs'
import { sheetRules, styleAt, styleOf } from './helpers/ui-sheets.mjs'

/** Renders <UILayoutChat> with `attributes` and the zones of `zones`, in SSR. */
const render = (context, attributes = '', zones = '', defaults) => renderGroup(context, ['LayoutChat'], `<UILayoutChat ${attributes}>${zones}<p>Messages</p></UILayoutChat>`, { defaults })

const header = '<snippet name="header"><strong>Chat</strong></snippet>'
const sidebar = '<snippet name="sidebar"><nav>Chats</nav></snippet>'
const composer = '<snippet name="composer"><form>Write</form></snippet>'

test('UILayoutChat: the zones keep the order sidebar, header, messages, composer', async (context) => {
	const html = await render(context, 'lang="es" data-shell="app"', sidebar + header + composer)
	const root = tag(html, /^<div\b/)
	assert.ok(classes(root).includes('ui-window-shell'))
	const shell = styleOf(await sheetRules('styles/shared/window-shell.css'), '.ui-window-shell')
	assert.deepEqual([shell.height, shell.overflow], ['var(--ui-viewport-height)', 'hidden'])
	assert.equal(attribute(root, 'data-shell'), 'app')
	const order = ['Saltar al contenido', '<nav>Chats</nav>', '<strong>Chat</strong>', '<p>Messages</p>', '<form>Write</form>'].map((text) => html.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`the zones keep their order: ${order}`,
	)
	// The sidebar is a child of the row, without a wrapper; the bar does not stick, because nothing scrolls under it.
	assert.ok(html.indexOf('<nav>Chats</nav>') < html.indexOf('<header'))
	assert.ok(!classes(tag(html, /^<header\b/)).includes('ui-clear-of-header'))
	assert.equal(styleOf(await sheetRules('styles/shared/shell-bar.css'), '.ui-shell-bar').position, undefined)
})

test('UILayoutChat: embedded fills its parent with a labelled section, without skip link', async (context) => {
	const html = await render(context, 'embedded label="Chat con Ana" mainId="x"')
	assert.equal(tags(html, /^<a\b/).length, 0)
	const section = tag(html, /^<section\b/)
	assert.equal(attribute(section, 'aria-label'), 'Chat con Ana')
	assert.ok(classes(tag(html, /^<div\b/)).includes('ui-layout-chat--embedded'))
	assert.ok(!classes(tag(html, /^<div\b/)).includes('ui-window-shell'))
	assert.equal(styleOf(await sheetRules('components/public/Layout/Chat/style.css'), '.ui-layout-chat--embedded').height, '100%')
	// Without a label the section has no name; mainId and skipLabel only count on the page.
	assert.equal(attribute(tag(await render(context, 'embedded'), /^<section\b/), 'aria-label'), undefined)
})

test('UILayoutChat: sidebarId paints the button of the drawer, only for narrow screens, and the header is the same as the dashboard one', async (context) => {
	const html = await render(context, 'sidebarId="chats"')
	const button = tag(html, /^<button\b/)
	assert.equal(attribute(button, 'command'), 'show-modal')
	assert.equal(attribute(button, 'commandfor'), 'chats-drawer')
	assert.equal(attribute(button, 'aria-label'), 'Abrir la barra lateral')
	assert.ok(classes(button).includes('ui-menu-only'))
	assert.equal(styleAt(await sheetRules('styles/shared/shell-bar.css'), '(width >= 54rem)', '.ui-menu-only').display, 'none')
	assert.ok(classes(tag(html, /^<header\b/)).includes('ui-menu-only'), 'without the header snippet the bar exists only for the button')
	const named = await render(context, 'sidebarId="chats" menuLabel="Menú"', header)
	assert.equal(attribute(tag(named, /^<button\b/), 'aria-label'), 'Menú')
	assert.ok(!classes(tag(named, /^<header\b/)).includes('ui-menu-only'))
	assert.equal(tags(await render(context), /^<header\b/).length, 0)
})

test('UILayoutChat: the composer zone exists only with its snippet, anchored below the messages', async (context) => {
	assert.ok(!(await render(context)).includes('ui-layout-chat__composer'))
	const html = await render(context, '', composer)
	assert.ok(classes(wrapperOf(html, '<form>Write</form>')).includes('ui-layout-chat__composer'))
	const zone = styleOf(await sheetRules('components/public/Layout/Chat/style.css'), '.ui-layout-chat__composer')
	assert.equal(zone['flex-shrink'], '0')
	assert.equal(zone.padding, 'var(--ui-space-2) var(--ui-layout-chat-margin) max(var(--ui-space-4), env(safe-area-inset-bottom))')
})

test('UILayoutChat: width and gutter set the side margin of the column and the messages take it as their padding', async (context) => {
	const html = await render(context, '')
	// The column computes the margin; the zone of the messages hands it to the list of <UIMessageScroller>.
	assert.ok(classes(wrapperOf(html, '<p>Messages</p>')).includes('ui-layout-chat__main'))
	const rules = await sheetRules('components/public/Layout/Chat/style.css')
	assert.equal(styleOf(rules, '.ui-layout-chat__column')['--ui-layout-chat-margin'], 'max(var(--ui-container-padding), calc((100% - var(--ui-container-size)) / 2))')
	assert.equal(styleOf(rules, '.ui-layout-chat__main')['--ui-message-scroller-padding-inline'], 'var(--ui-layout-chat-margin)')
	for (const [attributes, width, gutter] of [
		['', 'md', 'md'],
		['width="xl" gutter="lg"', 'xl', 'lg'],
		['width="full" gutter="none"', 'full', 'none'],
	]) {
		const found = classes(tag(await render(context, attributes), /class="ui-layout-chat__column\b/))
		assert.ok(found.includes(`ui-container--width-${width}`), `${attributes}: ${found}`)
		assert.ok(found.includes(`ui-container--gutter-${gutter}`), `${attributes}: ${found}`)
	}
})

test('UILayoutChat: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { layoutChat: { class: 'app-shell', ui: { main: 'app-main', header: 'app-header' } } }
	const html = await render(context, "class=\"mine\" bind:ui=\"{ main: 'my-main', column: 'my-column', composer: 'my-composer' }\"", header + composer, defaults)
	const root = classes(tag(html, /^<div\b/))
	assert.ok(root.includes('app-shell') && root.includes('mine') && root.indexOf('app-shell') < root.indexOf('mine'))
	assert.ok(classes(wrapperOf(html, '<p>Messages</p>')).includes('app-main') && classes(wrapperOf(html, '<p>Messages</p>')).includes('my-main'))
	assert.ok(classes(tag(html, /my-column/)).includes('ui-layout-chat__column'))
	assert.ok(classes(tag(html, /my-composer/)).includes('ui-layout-chat__composer'))
	assert.ok(classes(tag(html, /^<header\b/)).includes('app-header'))
})

const list = '<snippet name="listHeader"><strong>Chats</strong></snippet><snippet name="list"><ul><li>Ana</li></ul></snippet>'
const groups = "bind:sidebar=\"{ label: 'Principal', groups: [{ items: [{ label: 'Inicio', href: '/' }] }], user: { name: 'Ana Pérez' } }\""
/** The element whose markup starts at the first opening tag that matches, up to its closing tag of the same name. */
const barOf = (html, text) => new RegExp(`<header\\b(?:(?!</header>)[\\s\\S])*${text}[\\s\\S]*?</header>`).exec(html)[0]

test('UILayoutChat `sidebar` paints the sidebar and the button of the list opens its drawer', async (context) => {
	const html = await render(context, groups, list + header)
	const drawer = attribute(tag(html, /^<dialog\b/), 'id')
	assert.equal(attribute(tag(barOf(html, 'Chats'), /^<button\b/), 'commandfor'), drawer)
	assert.equal(tags(html, /command="show-modal"/).length, 1, 'the bar of the conversation goes back to the list instead')
	const order = ['Inicio', '<strong>Chats</strong>', '<li>Ana</li>', '<strong>Chat</strong>', '<p>Messages</p>'].map((text) => html.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`${order}`,
	)
})

test('UILayoutChat: the sidebar snippet wins over the `sidebar` prop', async (context) => {
	const html = await render(context, groups, sidebar)
	assert.ok(html.includes('<nav>Chats</nav>') && !html.includes('Inicio'))
})

for (const [name, attributes, hidden, shown] of [
	['the list by default', '', 'conversation', 'list'],
	['the conversation with model:detail', 'model:detail="open"', 'list', 'conversation'],
]) {
	test(`UILayoutChat: below lg it shows ${name}`, async (context) => {
		const html = await renderGroup(context, ['LayoutChat'], `<UILayoutChat ${attributes}>${list}${header}<p>Messages</p></UILayoutChat>`, { script: 'const open = signal(true)' })
		const pane = (id) => tag(html, new RegExp(`\\sid="[^"]*-${id}"`))
		assert.ok(classes(pane(hidden)).includes('ui-layout-chat__other-pane'))
		assert.ok(!classes(pane(shown)).includes('ui-layout-chat__other-pane'))
		assert.equal(attribute(pane('list'), 'aria-label'), 'Conversaciones')
		// The skip link leads to the conversation: it is there only with its destination.
		assert.equal(classes(tag(html, /href="#contenido"/)).includes('ui-layout-chat__other-pane'), shown === 'list')
		const back = tag(barOf(html, 'Chat<'), /^<button\b/)
		assert.equal(attribute(back, 'aria-controls'), attribute(pane('list'), 'id'))
		assert.equal(attribute(back, 'aria-label'), 'Volver')
		assert.ok(classes(back).includes('ui-layout-chat__back-only'))
		const rules = await sheetRules('components/public/Layout/Chat/style.css')
		assert.equal(styleAt(rules, '(width < 64rem)', '.ui-layout-chat__other-pane').display, 'none')
		assert.equal(styleAt(rules, '(width >= 64rem)', '.ui-layout-chat__back-only').display, 'none')
	})
}

test('UILayoutChat `selected`: without a conversation there is no header or composer, and the way back stays', async (context) => {
	const html = await render(context, 'bind:selected="false"', list + header + composer)
	assert.ok(html.includes('<p>Messages</p>') && !html.includes('<strong>Chat</strong>') && !html.includes('<form>Write</form>'))
	assert.ok(classes(tag(barOf(html, 'Volver'), /^<header\b/)).includes('ui-layout-chat__back-only'))
	assert.equal(tags(await render(context, 'bind:selected="false"', header), /^<header\b/).length, 0)
})
