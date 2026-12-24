import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tag, tags, wrapperOf } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

/** Renders <UILayoutDefault> with `attributes` and the zones of `zones`, in SSR. */
const render = (context, attributes = '', zones = '', defaults) => renderGroup(context, ['LayoutDefault'], `<UILayoutDefault ${attributes}>${zones}<p>Body</p></UILayoutDefault>`, { defaults })

const header = '<snippet name="header"><header>Brand</header></snippet>'
const footer = '<snippet name="footer"><footer>End</footer></snippet>'

test('UILayoutDefault: the content goes between the header and the footer and takes the rest of the column', async (context) => {
	const html = await render(context, '', header + footer)
	// The order of the document: skip link, header, content and footer.
	const order = ['Saltar al contenido', '<header>Brand</header>', '<p>Body</p>', '<footer>End</footer>'].map((text) => html.indexOf(text))
	assert.ok(order.every((at) => at >= 0) && order.every((at, index) => index === 0 || at > order[index - 1]), `the zones keep their order: ${order}`)
	// The content brings the landmarks: the zones are <div>, so a <header> never nests in another one.
	assert.equal(tags(html, /^<header\b/).length, 1)
	assert.equal(tags(html, /^<footer\b/).length, 1)
	assert.deepEqual(classes(wrapperOf(html, '<p>Body</p>')), ['ui-layout-default__main', 'ui-page-shell-body'])
	assert.deepEqual(classes(tag(html, /^<div\b/)), ['ui-component', 'ui-layout-default', 'ui-page-shell', 'ui-layout-default--sticky'])
	const rules = await sheetRules('styles/shared/page-shell.css')
	const root = styleOf(rules, '.ui-page-shell')
	assert.deepEqual([root['flex-direction'], root['min-height']], ['column', 'var(--ui-viewport-height)'])
	assert.equal(styleOf(rules, '.ui-page-shell-body').flex, '1')
})

test('UILayoutDefault: without the header and footer snippets their zones are not painted', async (context) => {
	const html = await render(context)
	assert.equal(tags(html, /^<div\b/).length, 2, 'the root and the zone of the content')
	assert.ok(html.includes('<p>Body</p>'))
})

test('UILayoutDefault: the other attributes reach the root', async (context) => {
	const root = tag(await render(context, 'lang="es" data-shell="app"'), /^<div\b/)
	assert.equal(attribute(root, 'lang'), 'es')
	assert.equal(attribute(root, 'data-shell'), 'app')
})

test('UILayoutDefault: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { layoutDefault: { class: 'app-shell', ui: { main: 'app-main', header: 'app-header' } } }
	const html = await render(context, 'class="mine" bind:ui="{ main: \'my-main\', footer: \'my-footer\' }"', header + footer, defaults)
	const root = classes(tag(html, /^<div\b/))
	assert.ok(root.includes('app-shell') && root.includes('mine'))
	assert.ok(root.indexOf('app-shell') < root.indexOf('mine'), 'the class of the instance comes after the one of ui.defaults')
	const main = classes(wrapperOf(html, '<p>Body</p>'))
	assert.ok(main.includes('app-main') && main.includes('my-main'))
	assert.ok(classes(tag(html, /app-header/)).includes('ui-layout-default__header'))
	assert.ok(classes(tag(html, /my-footer/)).includes('ui-layout-default__footer'))
})

test('UILayoutDefault: sticky and overlay place the header zone', async (context) => {
	for (const [attributes, present, absent, tracks] of [
		['', ['--sticky'], ['--overlay'], false],
		['bind:sticky="false"', [], ['--sticky', '--overlay'], false],
		['overlay bind:sticky="false"', ['--overlay'], ['--sticky'], false],
		['overlay', ['--sticky', '--overlay'], [], true],
	]) {
		const html = await render(context, attributes, header)
		const root = classes(tag(html, /^<div\b/))
		for (const value of present) assert.ok(root.includes(`ui-layout-default${value}`), `${attributes}: ${value}`)
		for (const value of absent) assert.ok(!root.includes(`ui-layout-default${value}`), `${attributes}: no ${value}`)
		assert.equal(tags(html, /class="ui-layout-default__header\b/).length, 1, attributes)
		// Only the fixed, transparent header needs to know that the page scrolled: its sentinel is the first child of the root.
		assert.equal(/<span[^>]*aria-hidden="true"/.test(html), tracks, attributes)
		assert.equal(attribute(tag(html, /^<div\b/), 'data-scrolled'), undefined, 'the page starts at the top')
	}
	const rules = await sheetRules('components/public/Layout/Default/style.css')
	const zone = '> .ui-layout-default__header'
	for (const [selector, position] of [
		[`.ui-layout-default--sticky ${zone}`, 'sticky'],
		[`.ui-layout-default--overlay ${zone}`, 'absolute'],
		[`.ui-layout-default--sticky.ui-layout-default--overlay ${zone}`, 'fixed'],
	])
		assert.equal(styleOf(rules, selector).position, position, selector)
	for (const selector of [`.ui-layout-default--overlay:not(.ui-layout-default--sticky) ${zone} > *`, `.ui-layout-default--sticky.ui-layout-default--overlay:not([data-scrolled]) ${zone} > *`]) assert.equal(styleOf(rules, selector)['background-color'], 'transparent', selector)
})

test('UILayoutDefault: an overlay header gives its height to the zone of the page, and without a header nothing', async (context) => {
	for (const [attributes, zones, expected] of [
		['overlay', header, true],
		['overlay bind:sticky="false"', header, true],
		['', header, false],
		['overlay', '', false],
	])
		assert.equal(classes(wrapperOf(await render(context, attributes, zones), '<p>Body</p>')).includes('ui-layout-default__main--overlay'), expected, `${attributes} ${zones}`)
	const rules = await sheetRules('components/public/Layout/Default/style.css')
	assert.equal(styleOf(rules, '.ui-layout-default__main--overlay > :first-child:is(main, section)')['--ui-header-offset'], 'var(--ui-header-height)')
})
