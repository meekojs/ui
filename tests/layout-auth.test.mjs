import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleAt, styleOf } from './helpers/ui-sheets.mjs'

/** Renders <UILayoutAuth> with `attributes` and the zones of `zones`, in SSR. */
const render = (context, attributes = '', zones = '', defaults) => renderGroup(context, ['LayoutAuth'], `<UILayoutAuth ${attributes}>${zones}<form>Form</form></UILayoutAuth>`, { defaults })

const zone = (name, text) => `<snippet name="${name}">${text}</snippet>`
const everything = zone('header', '<nav>Top</nav>') + zone('brand', '<b>Brand</b>') + zone('heading', '<h1>Title</h1>') + zone('footer', '<p>Terms</p>') + zone('aside', '<q>Quote</q>')

/** The classes of the opening tag that holds `marker`, decoded. */
const classesOf = (html, marker) => classes(tag(html, new RegExp(marker)))

test('UILayoutAuth: the zones keep the document order', async (context) => {
	const html = await render(context, 'layout="split" skipLabel="Ir al formulario"', everything)
	const order = ['Ir al formulario', '<nav>Top</nav>', '<b>Brand</b>', '<h1>Title</h1>', '<form>Form</form>', '<p>Terms</p>', '<q>Quote</q>'].map((text) => html.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`the zones keep their order: ${order}`,
	)
})

test('UILayoutAuth: without its snippets the zones are not painted', async (context) => {
	const html = await render(context)
	assert.equal(tags(html, /^<aside\b/).length, 0)
	assert.ok(!html.includes('Brand') && !html.includes('Title') && !html.includes('Terms'))
	// The root, the body, the column, the zone of the content, the panel and the content remain: no header, brand, heading or footer.
	assert.equal(tags(html, /^<div\b/).length, 6)
})

test('UILayoutAuth: the aside exists only in split with its snippet, on the side asideSide', async (context) => {
	for (const [attributes, zones, present, side] of [
		['', everything, false],
		['layout="centered" asideSide="start"', everything, false],
		['layout="split"', zone('brand', '<b>Brand</b>'), false],
		['layout="split"', everything, true, 'end'],
		['layout="split" asideSide="end"', everything, true, 'end'],
		['layout="split" asideSide="start"', everything, true, 'start'],
	]) {
		const html = await render(context, attributes, zones)
		assert.equal(tags(html, /^<aside\b/).length, present ? 1 : 0, `${attributes}: aside`)
		const body = classesOf(html, 'class="ui-layout-auth__body\\b')
		assert.equal(body.includes('ui-layout-auth__body--layout-split'), present, `${attributes}: halves`)
		if (present) assert.ok(body.includes(`ui-layout-auth__body--aside-side-${side}`), `${attributes}: side`)
	}
	const rules = await sheetRules('components/public/Layout/Auth/style.css')
	const wide = '(width >= 75rem)'
	assert.equal(styleAt(rules, wide, '.ui-layout-auth__body--layout-split')['grid-template-columns'], 'minmax(0, 1fr) minmax(0, 1fr)')
	for (const [side, part, column] of [
		['end', 'column', '1'],
		['end', 'aside', '2'],
		['start', 'column', '2'],
		['start', 'aside', '1'],
	])
		assert.equal(styleAt(rules, wide, `.ui-layout-auth__body--aside-side-${side} > .ui-layout-auth__${part}`)['grid-column-start'], column, `${side} ${part}`)
	const aside = styleAt(rules, wide, '.ui-layout-auth__aside')
	assert.deepEqual([aside.position, aside['inset-block-start'], aside.height], ['sticky', '0', 'var(--ui-viewport-height)'])
	assert.equal(styleAt(rules, '(width < 75rem)', '.ui-layout-auth__aside').display, 'none')
})

test('UILayoutAuth: variant card puts the panel on the card, the page on the muted surface and the footer outside', async (context) => {
	const plain = await render(context, '', everything)
	assert.ok(!classesOf(plain, '^<div\\b').includes('ui-surface-neutral'))
	assert.ok(!classesOf(plain, 'class="ui-layout-auth__panel\\b').includes('ui-surface-raised'))
	const html = await render(context, 'variant="card"', everything)
	assert.ok(classesOf(html, '^<div\\b').includes('ui-surface-neutral'))
	const panel = classesOf(html, 'ui-surface-raised')
	for (const name of ['ui-layout-auth__panel', 'ui-card', 'ui-card--padding-lg', 'ui-variant-surface', 'ui-tone-neutral']) assert.ok(panel.includes(name), name)
	const rules = await sheetRules('components/public/Layout/Auth/style.css')
	assert.equal(styleOf(rules, '.ui-layout-auth__panel.ui-card').padding, 'var(--card-padding)')
	// The brand, the heading and the form are inside the panel; the footer is not.
	const start = html.indexOf('ui-surface-raised')
	const end = html.indexOf('<p>Terms</p>')
	assert.ok(html.indexOf('<b>Brand</b>') > start && html.indexOf('<form>Form</form>') > start)
	assert.ok(html.lastIndexOf('</div>', end) > html.indexOf('<form>Form</form>'), 'the footer is after the panel closes')
})

test('UILayoutAuth: width, gutter and align set the column, its margin and the alignment of the text', async (context) => {
	for (const [attributes, width, gutter, align] of [
		['', undefined, 'md', 'center'],
		['width="sm" gutter="none" align="start"', 'sm', 'none', 'start'],
		['width="lg" gutter="lg"', 'lg', 'lg', 'center'],
	]) {
		const html = await render(context, attributes, everything)
		const main = classesOf(html, 'class="ui-layout-auth__main\\b')
		assert.deepEqual(
			main.filter((name) => name !== 'ui-layout-auth__main'),
			width ? ['ui-layout-auth__main--sized', `ui-container--width-${width}`] : [],
			`${attributes}: width`,
		)
		assert.ok(classesOf(html, 'class="ui-layout-auth__column\\b').includes(`ui-container--gutter-${gutter}`), `${attributes}: gutter`)
		for (const part of ['brand', 'heading', 'footer']) assert.ok(classesOf(html, `class="ui-layout-auth__${part}\\b`).includes(`ui-layout-auth__${part}--align-${align}`), `${attributes}: ${part} ${align}`)
	}
	const rules = await sheetRules('components/public/Layout/Auth/style.css')
	assert.equal(styleOf(rules, '.ui-layout-auth__main')['max-width'], 'var(--ui-layout-auth-width)')
	assert.equal(styleOf(rules, '.ui-layout-auth__main--sized')['max-width'], 'var(--ui-container-size)')
	for (const align of ['start', 'center']) for (const part of ['brand', 'heading', 'footer']) assert.equal(styleOf(rules, `.ui-layout-auth__${part}--align-${align}`)['text-align'], align)
})

test('UILayoutAuth: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { layoutAuth: { class: 'site-shell', ui: { column: 'site-column', main: 'site-main' } } }
	const ui = "{ body: 'my-body', column: 'my-column', header: 'my-header', main: 'my-main', panel: 'my-panel', brand: 'my-brand', heading: 'my-heading', content: 'my-content', footer: 'my-footer', aside: 'my-aside' }"
	const html = await render(context, `layout="split" data-shell="auth" class="mine" bind:ui="${ui}"`, everything, defaults)
	const root = tag(html, /^<div\b/)
	assert.equal(attribute(root, 'data-shell'), 'auth')
	assert.ok(classes(root).includes('site-shell') && classes(root).includes('mine') && classes(root).indexOf('site-shell') < classes(root).indexOf('mine'))
	for (const [marker, part] of [
		['my-body', 'body'],
		['my-column', 'column'],
		['my-header', 'header'],
		['my-main', 'main'],
		['my-panel', 'panel'],
		['my-brand', 'brand'],
		['my-heading', 'heading'],
		['my-content', 'content'],
		['my-footer', 'footer'],
		['my-aside', 'aside'],
	]) {
		assert.ok(classesOf(html, marker).includes(`ui-layout-auth__${part}`), marker)
	}
	assert.ok(classesOf(html, 'my-column').includes('site-column') && classesOf(html, 'my-main').includes('site-main'))
})
