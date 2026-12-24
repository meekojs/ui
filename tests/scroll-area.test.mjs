import assert from 'node:assert/strict'
import test from 'node:test'

import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

test('a scroll area is a plain box with the thin native scrollbar, without a region role', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'ScrollArea', '<Component><p>Long text</p></Component>')
	assert.match(html, /^<div class="ui-component ui-scroll-area ui-focus-ring ui-scroll-area--orientation-vertical"/)
	const rules = await sheetRules('components/public/ScrollArea/style.css')
	assert.ok(underApp(rules))
	const box = styleOf(rules, '.ui-scroll-area')
	assert.deepEqual([box['overscroll-behavior'], box['scrollbar-width'], box['scrollbar-color']], ['contain', 'thin', 'var(--ui-scroll-area-thumb, var(--ui-border-strong)) var(--ui-scroll-area-track, transparent)'])
	assert.equal(styleOf(rules, '.ui-scroll-area--orientation-vertical').overflow, 'hidden auto')
	assert.doesNotMatch(html, /role=|tabindex=|aria-label=/, 'with nothing focusable and no name, it adds no semantics of its own')
	assert.match(html, /<p[^>]*>Long text<\/p>/)
})

test('with a label it is a region that the keyboard reaches', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'ScrollArea', '<Component label="Changelog" id="log"><p>Long text</p></Component>')
	assert.match(html, /^<div(?=[^>]*\srole="region")(?=[^>]*\saria-label="Changelog")(?=[^>]*\stabindex="0")(?=[^>]*\sid="log")[^>]*>/)
	assert.match(html, /^<div[^>]*class="[^"]*\bui-focus-ring\b/, 'the focus ring of the context')
	const labelled = await renderComponent(context, 'ScrollArea', '<Component aria-labelledby="title"><p>Long text</p></Component>')
	assert.match(labelled, /^<div(?=[^>]*\srole="region")(?=[^>]*\saria-labelledby="title")(?=[^>]*\stabindex="0")/, 'a name from another element is also a name')
})

test('orientation and maxHeight pick from the scale of tokens, and the class of the instance wins', { timeout: 30_000 }, async (context) => {
	const horizontal = await renderComponent(context, 'ScrollArea', '<Component orientation="horizontal" maxHeight="lg" class="rounded-md border">x</Component>')
	assert.match(horizontal, /^<div class="(?=[^"]*\bui-scroll-area--orientation-horizontal\b)(?=[^"]*\bui-scroll-area--max-height-lg\b)[^"]*\brounded-md border"/)
	const rules = await sheetRules('components/public/ScrollArea/style.css')
	assert.equal(styleOf(rules, '.ui-scroll-area--orientation-both').overflow, 'auto')
	assert.equal(styleOf(rules, '.ui-scroll-area--max-height-sm')['max-height'], 'var(--ui-scroll-area-max-height-sm)')
	const plain = await renderComponent(context, 'ScrollArea', '<Component>x</Component>')
	assert.doesNotMatch(plain, /--max-height-/, 'no maximum height by default')
})
