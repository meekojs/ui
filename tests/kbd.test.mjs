import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['Kbd'], template, options)

test('UIKbd with the default snippet is one <kbd> with the box of a key, the one of the command palette', async (context) => {
	const html = await page(context, '<UIKbd><snippet name="default">Esc</snippet></UIKbd>')
	const key = element(html, 'kbd')
	assert.deepEqual(key.classes, ['ui-component', 'ui-kbd', 'ui-kbd--size-md'])
	const rules = await sheetRules('components/public/Kbd/style.css')
	assert.ok(underApp(rules))
	const box = styleOf(rules, '.ui-kbd:not(.ui-kbd--combo)')
	assert.deepEqual([box['border-radius'], box['border-color'], box['background-color'], box['font-family'], box.color], ['var(--ui-radius-xs)', 'var(--ui-border)', 'var(--ui-panel)', 'var(--ui-font-mono)', 'var(--ui-foreground-muted)'])
	assert.equal(styleOf(rules, '.ui-kbd--size-md')['font-size'], 'var(--ui-font-size-sm)')
	assert.match(html, /^<kbd[^>]*>Esc<\/kbd>$/)
})

test('UIKbd size sm lowers the text and a class and ui reach the box', async (context) => {
	const html = await page(context, '<UIKbd size="sm" class="mine" bind:ui="{ base: \'my-base\' }"><snippet name="default">K</snippet></UIKbd>')
	const key = element(html, 'kbd')
	for (const name of ['ui-kbd--size-sm', 'mine', 'my-base']) assert.ok(key.classes.includes(name), name)
	assert.ok(!key.classes.includes('ui-kbd--size-md'))
})

test('UIKbd with keys is a <kbd> of <kbd>, one per key, with a separator hidden from assistive technology', async (context) => {
	const html = await page(context, "<UIKbd bind:keys=\"['Ctrl', 'Shift', 'K']\" />")
	assert.match(html, /^<kbd[^>]*>.*<\/kbd>$/)
	assert.equal(html.match(/<kbd/g)?.length, 4, 'the outer one and three keys')
	assert.deepEqual(
		[...html.matchAll(/<kbd[^>]*>([^<]+)<\/kbd>/g)].map(([, text]) => text),
		['Ctrl', 'Shift', 'K'],
	)
	assert.equal(html.match(/<span[^>]*aria-hidden="true"[^>]*>\+<\/span>/g)?.length, 2, 'a separator between keys, none before the first')
	const outer = element(html, 'kbd')
	assert.ok(outer.classes.includes('ui-kbd--combo'))
	assert.match(html.match(/<kbd[^>]*>Ctrl/)?.[0], /class="ui-kbd__key"/)
	const rules = await sheetRules('components/public/Kbd/style.css')
	const combo = styleOf(rules, '.ui-kbd--combo')
	assert.deepEqual([combo['border-width'], combo['background-color'], combo.padding], ['0', 'transparent', '0'], 'the combination has no box of its own')
	assert.equal(styleOf(rules, '.ui-kbd__key')['background-color'], 'var(--ui-panel)')
})

test('UIKbd separator changes the text between the keys, and one key has no separator', async (context) => {
	const html = await page(context, '<UIKbd bind:keys="[\'g\', \'i\']" separator="then" />')
	assert.match(html, /<span[^>]*aria-hidden="true"[^>]*>then<\/span>/)
	assert.doesNotMatch(await page(context, '<UIKbd bind:keys="[\'⌘\']" />'), /<span/)
})

test('ui.defaults.kbd gives size, class and ui, the instance wins, and it is validated', async (context) => {
	const defaults = { kbd: { size: 'sm', class: 'app-kbd' } }
	validateDefaults(defaults)
	const themed = element(await page(context, '<UIKbd><snippet name="default">K</snippet></UIKbd>', { defaults }), 'kbd')
	assert.ok(themed.classes.includes('ui-kbd--size-sm') && themed.classes.includes('app-kbd'))
	const own = element(await page(context, '<UIKbd size="md"><snippet name="default">K</snippet></UIKbd>', { defaults }), 'kbd')
	assert.ok(own.classes.includes('ui-kbd--size-md'))
	assert.throws(() => validateDefaults({ kbd: { size: 'lg' } }), /invalid defaults\.kbd\.size/)
})
