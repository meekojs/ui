import assert from 'node:assert/strict'
import test from 'node:test'

import { builtinMessages } from '../dist/app/messages/resolve.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, tag, tags } from './helpers/group-render.mjs'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const snippets = `
	<snippet name="listHeader"><h2>Bandeja</h2></snippet>
	<snippet name="list"><ul><li>Ana</li></ul></snippet>
	<snippet name="detailHeader"><h3>Ana Pérez</h3></snippet>
	<snippet name="detail"><p>Hola</p></snippet>
	<snippet name="detailFooter"><form>Responder</form></snippet>
	<snippet name="empty"><p>Elige una conversación</p></snippet>
`
const sheet = () => sheetRules('components/public/SplitView/style.css')
/** What `selector` declares from `64rem`, where both panes are on screen. */
const wide = (rules, selector) =>
	Object.assign(
		{},
		...rules
			.filter(
				(rule) =>
					rule.media === '(width >= 64rem)' &&
					rule.selector
						.split(',')
						.map((part) => part.trim())
						.includes(selector),
			)
			.map((rule) => rule.declarations),
	)
const view = (attributes, content = snippets) => `<Component listLabel="Conversaciones" detailLabel="Conversación" ${attributes}>${content}</Component>`
const pane = (html, id) => tag(html, new RegExp(`^<section[^>]*id="[^"]*-${id}"`))

test('UISplitView paints a card with two named sections, the list and the detail', async (context) => {
	const html = await renderComponent(context, 'SplitView', view(''))
	const card = tag(html, /^<section\b/)
	assert.ok(classes(card).includes('ui-split-view'), 'the root is the card')
	assert.equal(styleOf(await sheet(), '.ui-split-view').overflow, 'hidden', 'which clips its panes')
	const list = pane(html, 'list')
	const detail = pane(html, 'detail')
	assert.equal(attribute(list, 'aria-label'), 'Conversaciones')
	assert.equal(attribute(detail, 'aria-label'), 'Conversación')
	// Both panes take the focus from code: the one that appears on a narrow screen receives it.
	assert.equal(attribute(list, 'tabindex'), '-1')
	assert.equal(attribute(detail, 'tabindex'), '-1')
	assert.equal(attribute(detail, 'aria-busy'), undefined)
	for (const text of ['Bandeja', 'Ana', 'Ana Pérez', 'Hola', 'Responder']) assert.match(html, new RegExp(`>${text}<`))
	assert.doesNotMatch(html, /Elige una conversación/, 'with something chosen, the detail is not empty')
})

test('UISplitView shows one pane below lg: the list by default, the detail with model:detail', async (context) => {
	const listed = await renderComponent(context, 'SplitView', view(''))
	assert.ok(!classes(tag(listed, /^<section\b/)).includes('ui-split-view--detail'))
	const shown = await renderComponent(context, 'SplitView', view('model:detail="open"'), { script: 'const open = signal(true)' })
	assert.ok(classes(tag(shown, /^<section\b/)).includes('ui-split-view--detail'))
	const rules = await sheet()
	assert.equal(
		styleOf(
			rules.filter((rule) => !rule.media),
			'.ui-split-view__detail',
		).display,
		'none',
	)
	assert.equal(
		styleOf(
			rules.filter((rule) => !rule.media),
			'.ui-split-view--detail > .ui-split-view__body > .ui-split-view__list',
		).display,
		'none',
	)
	assert.equal(wide(rules, '.ui-split-view__detail').display, 'flex', 'side by side from lg')
	assert.equal(wide(rules, '.ui-split-view--detail > .ui-split-view__body > .ui-split-view__list').display, 'flex')
	// The button that goes back to the list: only where one pane is shown, and it controls the list.
	const back = tag(shown, /aria-controls="[^"]*-list"/)
	assert.match(shown, new RegExp(`<span[^>]*>${builtinMessages.es.splitView.back}</span></button>`))
	assert.ok(classes(back).includes('ui-split-view__back'))
	assert.equal(wide(rules, '.ui-split-view__back').display, 'none')
})

test('UISplitView `selected`, `loading` and their snippets decide what the detail shows', async (context) => {
	const empty = await renderComponent(context, 'SplitView', view('bind:selected="false"'))
	assert.match(empty, /Elige una conversación/)
	assert.doesNotMatch(empty, />Hola</)
	assert.doesNotMatch(empty, />Ana Pérez</, 'without something chosen the detail has no header of its own')
	assert.equal(tags(empty, /class="[^"]*\bui-split-view__detail-header--bare\b/).length, 1, 'its strip stays only for the button that goes back')
	assert.equal(wide(await sheet(), '.ui-split-view__detail-header--bare').display, 'none')
	const loading = await renderComponent(context, 'SplitView', view('bind:loading="true"'))
	assert.equal(attribute(pane(loading, 'detail'), 'aria-busy'), 'true')
	assert.match(loading, /role="status"/, 'the markers of UISkeleton announce the loading')
	assert.doesNotMatch(loading, />Hola</)
	const own = await renderComponent(context, 'SplitView', view('bind:loading="true"', `${snippets}<snippet name="loading"><p>Cargando la conversación</p></snippet>`))
	assert.match(own, /Cargando la conversación/)
	assert.doesNotMatch(own, /role="status"/)
})

test('UISplitView `columns`, `padding`, `backLabel` and `ui` reach the card and the panes', async (context) => {
	const html = await renderComponent(context, 'SplitView', view(`columns="balanced" padding="sm" backLabel="Volver a la bandeja" class="h-96" bind:ui="{ body: 'my-body', detailBody: 'p-0', list: 'my-list' }"`))
	const card = tag(html, /^<section\b/)
	assert.ok(classes(card).includes('h-96'))
	assert.ok(classes(card).includes('ui-card--padding-sm'), 'padding is the one of the card')
	const body = tag(html, /class="[^"]*\bui-split-view__body\b/)
	assert.ok(classes(body).includes('my-body'))
	assert.ok(classes(card).includes('ui-split-view--columns-balanced'))
	assert.ok(classes(pane(html, 'list')).includes('my-list'))
	assert.ok(tags(html, /class="ui-split-view__detail-body p-0"/).length >= 1, 'the body of the detail takes the classes of the app')
	assert.match(html, /Volver a la bandeja<\/span><\/button>/)
})

test('UISplitView: ui.defaults, the columns and the messages', async () => {
	assert.doesNotThrow(() => validateDefaults({ splitView: { class: 'x', ui: { list: 'y' } } }))
	const rules = await sheet()
	for (const [columns, first] of [
		['balanced', '1fr'],
		['list-narrow', '0.78fr'],
		['list-wide', '1.22fr'],
	])
		assert.match(wide(rules, `.ui-split-view--columns-${columns} > .ui-split-view__body`)['grid-template-columns'], new RegExp(`^minmax\\(var\\(--ui-split-view-list-min-width\\), ${first.replace('.', '\\.')}\\)`), columns)
	assert.equal(builtinMessages.es.splitView.back, 'Volver')
	assert.equal(builtinMessages.en.splitView.back, 'Back')
})

test('UISplitView: backIconOnly keeps only the arrow of the button that goes back, named by backLabel', async (context) => {
	const attributes = 'model:detail="open" backLabel="Volver a los chats"'
	const options = { script: 'const open = signal(true)' }
	const full = await renderComponent(context, 'SplitView', view(attributes), options)
	assert.match(full, /<span[^>]*>Volver a los chats<\/span><\/button>/)
	const only = await renderComponent(context, 'SplitView', view(attributes + ' backIconOnly'), options)
	const back = tag(only, /aria-controls="[^"]*-list"/)
	assert.equal(attribute(back, 'aria-label'), 'Volver a los chats')
	assert.equal(attribute(back, 'title'), 'Volver a los chats')
	assert.doesNotMatch(only, />Volver a los chats</, 'no visible text')
	assert.ok(classes(back).includes('ui-split-view__back') && classes(back).includes('ui-button--icon'), 'it is a square icon button')
})
