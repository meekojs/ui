import assert from 'node:assert/strict'
import test from 'node:test'

import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

test('a section header is an h2 with its eyebrow, its description and its actions, in the order of reading', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'SectionHeader', '<Component title="Plans" eyebrow="Pricing" description="Change whenever you want." headingId="plans" data-test="1"><snippet name="actions"><button type="button">Buy</button></snippet></Component>')
	assert.match(html, /^<div(?=[^>]*\sdata-test="1")[^>]*class="[^"]*\bui-section-header--layout-stacked\b/)
	assert.match(html, /<h2(?=[^>]*\sid="plans")[^>]*class="[^"]*\bui-type-heading-md\b[^"]*"[^>]*>\s*Plans\s*<\/h2>/)
	assert.match(html, /<p[^>]*class="[^"]*\bui-section-header__eyebrow\b[^"]*"[^>]*>\s*Pricing\s*<\/p>[\s\S]*<h2/, 'the eyebrow comes before the title')
	assert.match(html, /<\/h2>\s*<p[^>]*class="[^"]*\bui-section-header__description\b[^"]*"[^>]*>\s*Change whenever you want\.\s*<\/p>/)
	assert.match(html, /<\/p>\s*<\/div>\s*<div[^>]*class="[^"]*\bui-section-header__actions\b[^"]*"[^>]*>\s*<button type="button">Buy<\/button>/, 'the actions come after the text')
})

test('headingLevel, size, align and as change the heading and the block', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'SectionHeader', '<Component as="header" title="Notes" size="sm" align="center" bind:headingLevel="3" />')
	assert.match(html, /^<header[^>]*class="[^"]*\bui-section-header--align-center\b/)
	assert.match(html, /<h3[^>]*class="[^"]*\bui-type-heading-sm\b/)
	assert.doesNotMatch(html, /<p\b/, 'without description nor eyebrow, only the heading')
	const display = await renderComponent(context, 'SectionHeader', '<Component title="Meeko" size="display" bind:headingLevel="1" />')
	assert.match(display, /<h1[^>]*class="[^"]*\bui-type-display\b/)
})

test('the title keeps a measure of its own, centered with align="center", and ui.title can lift it', { timeout: 30_000 }, async (context) => {
	const start = await renderComponent(context, 'SectionHeader', '<Component title="Plans" />')
	assert.match(start, /<h2[^>]*class="[^"]*\bui-section-header__title\b/)
	const rules = await sheetRules('components/public/SectionHeader/style.css')
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-section-header__title')['max-width'], 'var(--ui-heading-measure)')
	assert.equal(styleOf(rules, '.ui-section-header__title')['margin-inline'], undefined)
	const centered = '.ui-section-header--layout-stacked.ui-section-header--align-center > * > .ui-section-header__title'
	assert.equal(styleOf(rules, centered)['margin-inline'], 'auto')
	const lifted = await renderComponent(context, 'SectionHeader', `<Component title="Plans" bind:ui="{ title: 'max-w-none' }" />`)
	const heading = lifted.match(/<h2[^>]*class="([^"]*)"/)[1].split(' ')
	assert.ok(heading.includes('max-w-none'), 'a utility wins over the sheet')
})

test('in split the description, the metadata and the actions form the right column', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'SectionHeader', '<Component layout="split" title="Base" description="Text"><snippet name="meta"><span data-meta="1">2026</span></snippet><snippet name="actions"><a href="/more">More</a></snippet></Component>')
	assert.match(html, /^<div[^>]*class="[^"]*\bui-section-header--layout-split\b/)
	assert.match(html, /<\/h2>\s*<\/div>\s*<div[^>]*class="[^"]*\bui-section-header__aside\b[^"]*"[^>]*>\s*<p[^>]*>\s*Text\s*<\/p>\s*<div[^>]*>\s*<span data-meta="1">2026<\/span>\s*<\/div>\s*<div[^>]*>\s*<a href="\/more">More<\/a>/)
	assert.equal([...html.matchAll(/Text/g)].length, 1, 'the description is written once')
	const bare = await renderComponent(context, 'SectionHeader', '<Component layout="split" title="Base" />')
	assert.equal([...bare.matchAll(/<div\b/g)].length, 2, 'without description, metadata or actions there is no right column: the root and the text')
})

test('the snippets eyebrow, description and leading replace or precede the text, and ui adds classes to the slots', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'SectionHeader', `<Component title="Orders" eyebrow="Ignored" description="Ignored too" class="mine" bind:ui="{ title: 'my-title' }"><snippet name="leading"><a href="/back">Back</a></snippet><snippet name="eyebrow"><span data-live="1">Live</span></snippet><snippet name="description">With <strong>markup</strong></snippet></Component>`)
	assert.doesNotMatch(html, /Ignored/)
	assert.match(html, /^<div[^>]*class="[^"]* mine"/)
	assert.match(html, /<div[^>]*>\s*<a href="\/back">Back<\/a>\s*<\/div>\s*<div[^>]*>\s*<div[^>]*>\s*<span data-live="1">Live<\/span>/, 'leading goes before the text, then the eyebrow')
	assert.match(html, /<h2[^>]*class="[^"]* my-title"/)
	assert.match(html, /With <strong>markup<\/strong>/)
})

test('only a stacked block is centered, and the rhythm and the type of the title follow the size', { timeout: 30_000 }, async (context) => {
	const rules = await sheetRules('components/public/SectionHeader/style.css')
	for (const { selector, declarations } of rules) if (declarations['text-align'] === 'center') assert.match(selector, /--layout-stacked/)
	assert.equal(styleOf(rules, '.ui-section-header--layout-split > * > .ui-section-header__description')['margin-block-start'], '0')
	assert.equal(styleOf(rules, '.ui-section-header__title').color, 'var(--ui-foreground)')
	const html = await renderComponent(context, 'SectionHeader', '<Component title="Plans" size="xl" description="Text" />')
	assert.match(html, /<h2[^>]*class="[^"]*\bui-type-heading-xl\b/)
	assert.match(html, /<p[^>]*class="[^"]*\bui-type-body\b/)
})

test('the snippet title goes inside the heading, in place of the prop', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'SectionHeader', '<Component headingId="news" title="Ignored"><snippet name="title">What is <em>new</em></snippet></Component>')
	assert.match(html, /<h2(?=[^>]*\sid="news")[^>]*>\s*What is <em>new<\/em>\s*<\/h2>/)
	assert.doesNotMatch(html, /Ignored/)
})
