import assert from 'node:assert/strict'
import test from 'node:test'

import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleAt, styleOf, underApp } from './helpers/ui-sheets.mjs'

const sheet = await sheetRules('components/public/Item/style.css')
const groupSheet = await sheetRules('components/public/Item/Group/style.css')
const hover = (selector) => sheet.find((rule) => rule.selector === selector && rule.media === '(hover: hover)')?.declarations['background-color']

const media = '<snippet name="media"><svg data-media="icon" aria-hidden="true" /></snippet>'
const actions = '<snippet name="actions"><button type="button">Invite</button></snippet>'

test('an item without a destination is a div with its medium, title, description and actions', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Item', `<Component title="Ana" description="Design" id="row">${media}${actions}<p data-extra="1">More</p></Component>`)
	assert.match(html, /^<div[^>]*\sid="row"/)
	assert.doesNotMatch(html, /<a\b/, 'no link, no anchor')
	assert.match(html, /<div[^>]*class="[^"]*\bui-item__media\b[^"]*"[^>]*>\s*<svg data-media="icon"/)
	assert.match(html, /<p[^>]*class="ui-item__title"[^>]*>\s*Ana\s*<\/p>/)
	assert.match(html, /<p[^>]*class="[^"]*\bui-item__description\b[^"]*"[^>]*>\s*Design\s*<\/p>/)
	assert.match(html, /<div[^>]*class="[^"]*\bui-item__actions\b[^"]*"[^>]*>\s*<button type="button">Invite<\/button>/)
	assert.match(html, /<p data-extra="1"[^>]*>More<\/p>/)
	assert.doesNotMatch(html, /ui-item--linked/, 'a row that is not a link does not answer the pointer')
	assert.ok(underApp(sheet) && underApp(groupSheet), 'a utility or a rule of the app wins')
	assert.equal(styleOf(sheet, '.ui-item__actions').position, 'relative')
})

test('an item with href is a link stretched over the row, and its actions stay outside the link', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Item', `<Component href="/ana" title="Ana" description="Design" target="_blank">${actions}</Component>`)
	assert.match(html, /<a(?=[^>]*\shref="\/ana")(?=[^>]*\starget="_blank")(?=[^>]*\srel="noopener noreferrer")(?=[^>]*class="ui-item__link ui-stretched-link")[^>]*>\s*Ana<span class="ui-sr-only"[^>]*> \(se abre en una pestaña nueva\)<\/span><\/a>/)
	assert.match(html, /^<div[^>]*class="[^"]*\bui-item--linked\b/)
	assert.equal(hover('.ui-item--linked:not(.ui-item--selected):hover'), 'var(--ui-hover)')
	const over = await sheetRules('styles/shared/stretched-link.css')
	assert.equal(styleOf(over, '.ui-stretched-link::after').position, 'absolute')
	assert.equal(styleOf(over, '.ui-stretched-link::after').inset, '0')
	assert.equal([...html.matchAll(/<a\b/g)].length, 1)
	// No interactive element inside the link: the button is after it.
	assert.doesNotMatch(html, /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<button/)
	assert.match(html, /<\/a>[\s\S]*<button type="button">Invite<\/button>/)
	assert.match(styleOf(over, '.ui-stretched-link:focus-visible::after').outline, /var\(--ui-focus\)$/, 'the ring is drawn on the row, not on the title')
})

test('variant and size choose the classes, and ui and class add to it', { timeout: 30_000 }, async (context) => {
	assert.equal(styleOf(sheet, '.ui-item--variant-outline')['border-color'], 'var(--ui-border)')
	assert.equal(styleOf(sheet, '.ui-item--variant-muted')['background-color'], 'var(--ui-panel)')
	assert.equal(styleOf(sheet, '.ui-item--size-sm')['--_media-size'], 'var(--ui-item-media-size-sm)')
	assert.equal(styleOf(sheet, '.ui-item').border, 'var(--ui-border-width) solid transparent', 'every variant has a border, so none moves the content')
	const html = await renderComponent(context, 'Item', `<Component title="Ana" variant="muted" size="sm" class="mine" bind:ui="{ title: 'my-title' }">${media}</Component>`)
	assert.match(html, /^<div class="[^"]*\bui-item--size-sm ui-item--variant-muted\b[^"]* mine"/)
	assert.match(html, /<p[^>]*class="[^"]*\bui-item__title\b[^"]* my-title"/)
})

test('reduced motion stops the transition of a linked row, with the selector that starts it', () => {
	const moving = sheet.filter(({ declarations }) => declarations['transition-property'])
	assert.ok(moving.length)
	for (const { selector } of moving)
		assert.ok(
			sheet.some((rule) => rule.selector === selector && /reduced-motion/.test(rule.media ?? '') && rule.declarations.transition === 'none'),
			selector,
		)
})

test('a group is a list of rows: a <ul role="list"> whose items are <li>, and rows that touch lose their corners', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'ItemGroup', '<Component aria-label="Team"><Item as="li" title="Ana" /><Item as="li" title="Luis" href="/luis" /></Component>', { also: ['Item'] })
	assert.match(html, /^<ul(?=[^>]*\srole="list")(?=[^>]*\saria-label="Team")[^>]*class="[^"]*\bui-item-group\b/)
	assert.equal([...html.matchAll(/<li\b/g)].length, 2)
	assert.doesNotMatch(html, /<div[^>]*class="[^"]*\bui-item-group\b/, 'the rows of a list are not divs')
	assert.match(html, /^<ul[^>]*class="[^"]*\bui-item-group--layout-divided\b/)
	assert.equal(styleOf(groupSheet, '.ui-item-group--layout-divided')['--ui-item-radius'], '0', 'the group takes the corners of its rows')
	assert.equal(styleOf(sheet, '.ui-item')['border-radius'], 'var(--ui-item-radius, var(--ui-radius-md))', 'and a row reads them from the group')
	assert.equal(styleOf(groupSheet, '.ui-item-group--layout-card > :not(:last-child)')['border-block-end-color'], 'var(--ui-border)')
})

test('a spaced group keeps the corners of its rows, a card is a box, and an item alone is a div', async (context) => {
	const spaced = await renderComponent(context, 'ItemGroup', '<Component layout="spaced"><Item as="li" title="Ana" variant="outline" /></Component>', { also: ['Item'] })
	assert.match(spaced, /<ul[^>]*class="[^"]*\bui-item-group--layout-spaced\b/)
	assert.doesNotMatch(spaced, /ui-item-group--(?:divided|card)/)
	const alone = await renderComponent(context, 'Item', '<Component title="Ana" />')
	assert.match(alone, /^<div\b/)
	const card = await renderComponent(context, 'ItemGroup', '<Component layout="card"><Item as="li" title="Ana" /></Component>', { also: ['Item'] })
	assert.match(card, /^<ul[^>]*class="(?=[^"]*\bui-item-group--layout-card\b)(?=[^"]*\bui-surface-neutral\b)/)
	assert.equal(styleOf(groupSheet, '.ui-item-group--layout-card').overflow, 'hidden')
	assert.equal(styleOf(groupSheet, '.ui-item-group--layout-card')['border-radius'], 'var(--ui-radius-lg)')
})

test('with type="button" the title is a button stretched over the row that answers the pointer, and the actions stay outside it', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Item', `<Component type="button" title="Ana" description="Design">${actions}</Component>`)
	assert.match(html, /<button(?=[^>]*\stype="button")(?=[^>]*class="ui-item__link ui-stretched-link")[^>]*>\s*Ana\s*<\/button>/)
	assert.doesNotMatch(html, /<a\b/)
	assert.doesNotMatch(html, /aria-pressed/, 'an action button without selected is not a toggle')
	assert.match(html, /^<div[^>]*class="[^"]*\bui-item--linked\b/)
	assert.match(html, /<\/button>[\s\S]*<button type="button">Invite<\/button>/, 'the actions come after the stretched button, not inside it')
})

test('selected marks the chosen row: aria-pressed on a button, aria-current="true" on a link, and the tone of color', { timeout: 30_000 }, async (context) => {
	const pressed = await renderComponent(context, 'Item', '<Component type="button" title="Ana" color="primary" bind:selected="true" />')
	assert.match(pressed, /<button[^>]*\saria-pressed="true"/)
	assert.match(pressed, /^<div class="(?=[^"]*\bui-tone-primary\b)(?=[^"]*\bui-item--tinted\b)(?=[^"]*\bui-item--linked\b)(?=[^"]*\bui-item--selected\b)[^"]*"/)
	assert.equal(styleOf(sheet, '.ui-item--tinted')['background-color'], 'var(--ui-tone-3)')
	assert.equal(hover('.ui-item--linked.ui-item--tinted:hover'), 'var(--ui-tone-4)', 'the neutral hover does not paint over a tinted selection')
	const released = await renderComponent(context, 'Item', '<Component type="button" title="Luis" bind:selected="false" />')
	assert.match(released, /<button[^>]*\saria-pressed="false"/)
	assert.doesNotMatch(released, /ui-item--(?:selected|tinted)/)
	const linked = await renderComponent(context, 'Item', '<Component href="/ana" title="Ana" bind:selected="true" />')
	assert.match(linked, /<a(?=[^>]*\shref="\/ana")(?=[^>]*\saria-current="true")/)
	assert.match(linked, /^<div class="(?![^"]*ui-item--tinted)[^"]*\bui-item--selected\b/)
	assert.equal(styleOf(sheet, '.ui-item--selected')['background-color'], 'var(--ui-selected)', 'without color, the neutral background of the selection')
	const unlinked = await renderComponent(context, 'Item', '<Component href="/ana" title="Ana" />')
	assert.doesNotMatch(unlinked, /aria-current/)
	assert.equal(styleOf(sheet, '.ui-item--tinted.ui-item--variant-outline')['border-color'], 'var(--ui-tone-7)')
	const colored = await renderComponent(context, 'Item', '<Component title="Ana" color="success" />')
	assert.doesNotMatch(colored, /ui-item--tinted/, 'the color tints only a selected row')
})

test('headingLevel makes the title a heading, and as an article or a list item', { timeout: 30_000 }, async (context) => {
	const heading = await renderComponent(context, 'Item', '<Component as="article" href="/ana" title="Ana" bind:headingLevel="3" />')
	assert.match(heading, /^<article\b/)
	assert.match(heading, /<h3[^>]*class="ui-item__title"[^>]*>\s*<a\b[^>]*>\s*Ana\s*<\/a>\s*<\/h3>/)
	const paragraph = await renderComponent(context, 'Item', '<Component title="Ana" />')
	assert.match(paragraph, /<p[^>]*>\s*Ana\s*<\/p>/)
	assert.doesNotMatch(paragraph, /<h[1-6]\b/)
})

test('the snippets title, meta, description and footer take the place of the text or join it', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Item', '<Component href="/ana" description="Ignored"><snippet name="title">Ana <em>P.</em></snippet><snippet name="meta"><time datetime="2026-12-01">1 dic</time></snippet><snippet name="description">From <strong>Madrid</strong></snippet><snippet name="footer"><span data-badge="1">New</span></snippet></Component>')
	assert.match(html, /<a\b[^>]*>\s*Ana <em>P\.<\/em>\s*<\/a>/, 'the title snippet goes inside the link')
	assert.match(html, /<div[^>]*class="[^"]*\bui-item__meta\b[^"]*"[^>]*>\s*<time datetime="2026-12-01">1 dic<\/time>/)
	assert.match(html, /<div[^>]*class="[^"]*\bui-item__description\b[^"]*"[^>]*>\s*From <strong>Madrid<\/strong>/)
	assert.doesNotMatch(html, /Ignored/, 'the description snippet replaces the prop')
	assert.match(html, /<div[^>]*class="[^"]*\bui-item__footer\b[^"]*"[^>]*>\s*<span data-badge="1">New<\/span>/)
	assert.match(html, /<\/a>[\s\S]*<span data-badge="1">/, 'the footer is after the link, above it')
})

test('size lg, orientation split and mediaVariant change the row, and the side padding follows --ui-item-padding-x', () => {
	assert.equal(styleOf(sheet, '.ui-item--size-lg').padding, 'var(--ui-space-6) var(--ui-item-padding-x, var(--ui-space-6))')
	assert.equal(styleOf(sheet, '.ui-item--size-md').padding, 'var(--ui-space-3) var(--ui-item-padding-x, var(--ui-space-4))')
	assert.equal(styleOf(sheet, '.ui-item--size-lg > .ui-item__content > .ui-item__header > .ui-item__title')['font-weight'], 'var(--ui-font-weight-semibold)')
	const split = '.ui-item--orientation-split > .ui-item__content'
	assert.equal(styleAt(sheet, '(width >= 40rem)', split).display, 'grid')
	assert.equal(styleAt(sheet, '(width >= 40rem)', `${split} > :is(.ui-item__description, .ui-item__extra, .ui-item__footer)`)['grid-column-start'], '2')
	assert.equal(styleOf(sheet, '.ui-item--media-plain > .ui-item__media').width, 'auto', 'a plain medium has its own size')
	assert.equal(styleOf(sheet, '.ui-item--media-icon > .ui-item__media')['background-color'], 'var(--ui-control)')
	assert.equal(styleOf(sheet, '.ui-item--media-avatar > .ui-item__media')['border-radius'], 'var(--ui-radius-full)')
})

test('a group can be an ordered list with a name, closed by lines, in columns and flush with the text around it', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'ItemGroup', '<Component as="ol" label="Steps" bordered flush bind:columns="2"><Item as="li" title="One" /><Item as="li" title="Two" /></Component>', { also: ['Item'] })
	assert.match(html, /^<ol(?=[^>]*\srole="list")(?=[^>]*\saria-label="Steps")[^>]*class="(?=[^"]*\bui-item-group--columns-2\b)(?=[^"]*\bui-item-group--bordered\b)(?=[^"]*\bui-item-group--flush\b)/)
	assert.equal(styleOf(groupSheet, '.ui-item-group--flush')['--ui-item-padding-x'], '0')
	assert.equal(styleOf(groupSheet, '.ui-item-group--bordered')['border-width'], 'var(--ui-border-width) 0')
	const grid = '.ui-item-group--layout-divided:is(.ui-item-group--columns-2, .ui-item-group--columns-3)'
	assert.equal(styleOf(groupSheet, `${grid} > *`)['border-block-start-color'], 'var(--ui-border)', 'in a grid every cell opens with its line')
	assert.equal(styleOf(groupSheet, `${grid}.ui-item-group--bordered`)['border-block-start-width'], '0', 'the first line is the one of the list')
	assert.equal([...html.matchAll(/<li\b/g)].length, 2)
	assert.equal(styleAt(groupSheet, '(width >= 64rem)', '.ui-item-group--columns-3')['grid-template-columns'], 'repeat(3, minmax(0, 1fr))')
	assert.ok(!groupSheet.some(({ selector, declarations }) => selector.includes('layout-spaced') && Object.keys(declarations).some((name) => name.startsWith('border'))), 'a spaced grid has no lines')
	const column = '.ui-item-group--layout-divided:not(.ui-item-group--columns-2, .ui-item-group--columns-3) > :not(:last-child)'
	assert.equal(styleOf(groupSheet, column)['border-block-end-color'], 'var(--ui-border)', 'one divided column keeps its lines')
})
