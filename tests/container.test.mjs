import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

test('UIContainer centers with a margin by default and with a side padding with center="padding"', async (context) => {
	for (const [attributes, present, absent] of [
		['', ['ui-container', 'ui-container--width-xl', 'ui-container--gutter-md'], ['ui-container--center-padding']],
		['center="padding" size="md"', ['ui-container--center-padding', 'ui-container--width-md'], []],
	]) {
		const html = await renderGroup(context, ['Container'], `<UIContainer ${attributes}>Body</UIContainer>`)
		const [root] = tags(html, /^<div\b/)
		for (const name of present) assert.ok(classes(root).includes(name), `${attributes}: ${name}`)
		for (const name of absent) assert.ok(!classes(root).includes(name), `${attributes}: no ${name}`)
	}
})

test('the sheet of UIContainer: a column of the width of the preset or of the application, centered by margin or padding', async () => {
	const rules = await sheetRules('components/Container/style.css')
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-container')['margin-inline'], 'auto')
	assert.equal(styleOf(rules, '.ui-container')['max-width'], 'var(--ui-container-size)')
	assert.equal(styleOf(rules, '.ui-container--width-md')['--ui-container-size'], 'var(--ui-container-max-width, var(--ui-container-md))')
	const padded = styleOf(rules, '.ui-container--center-padding')
	assert.deepEqual([padded['margin-inline'], padded['max-width']], ['0', 'none'])
})

test('UIContainer: the target of an anchor, named by its heading, with its other attributes on the root', async (context) => {
	const html = await renderGroup(context, ['Container'], '<UIContainer as="section" id="precios" aria-labelledby="precios-titulo" data-section="precios">Body</UIContainer>')
	const root = tag(html, /^<section\b/)
	for (const [name, value] of [
		['id', 'precios'],
		['aria-labelledby', 'precios-titulo'],
		['data-section', 'precios'],
	])
		assert.equal(attribute(root, name), value)
	const named = await renderGroup(context, ['Container'], '<UIContainer as="nav" ariaLabel="Secciones">Body</UIContainer>')
	assert.equal(attribute(tag(named, /^<nav\b/), 'aria-label'), 'Secciones')
})

test('UIPageHeader: the other attributes reach the root', async (context) => {
	const html = await renderGroup(context, ['PageHeader'], '<UIPageHeader title="Pedidos" id="cabecera" lang="es" data-page="orders" />')
	const root = tag(html, /^<header\b/)
	assert.deepEqual(
		['id', 'lang', 'data-page'].map((name) => attribute(root, name)),
		['cabecera', 'es', 'orders'],
	)
	assert.equal(attribute(root, 'title'), undefined, 'the title is the one of the page, not a tooltip')
})

for (const [component, tagName] of [
	['Container', 'div'],
	['Header', 'header'],
	['Footer', 'footer'],
]) {
	test(`UI${component}: width sets the maximum width, and its old name size still does`, async (context) => {
		const step = (size) => (component === 'Container' ? `ui-container--width-${size}` : `[--ui-container-size:var(--ui-container-max-width,var(--ui-container-${size}))]`)
		for (const [attributes, size] of [
			['width="md"', 'md'],
			['size="md"', 'md'],
			['width="md" size="lg"', 'md'],
		]) {
			const html = await renderGroup(context, component === 'Header' ? ['Header', 'Drawer'] : [component], `<UI${component} ${attributes} />`)
			assert.ok(
				tags(html, new RegExp(`^<(?:${tagName}|div)\\b`)).some((value) => classes(value).includes(step(size))),
				attributes,
			)
		}
	})
}
