import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleAt, styleOf } from './helpers/ui-sheets.mjs'

/** Renders <UILayoutBlog> with `attributes` and the zones of `zones`, in SSR. */
const render = (context, attributes = '', zones = '', defaults) => renderGroup(context, ['LayoutBlog', 'LayoutDefault', 'Disclosure'], `<UILayoutBlog ${attributes}>${zones}<p>Body</p></UILayoutBlog>`, { defaults })

const zone = (name, text) => `<snippet name="${name}">${text}</snippet>`
const everything = zone('header', '<header>Top</header>') + zone('aside', '<nav>Index</nav>') + zone('after', '<p>Next</p>') + zone('footer', '<footer>End</footer>')

/** The classes of the opening tag that holds `marker`, decoded. */
const classesOf = (html, marker) => classes(tag(html, new RegExp(marker)))

test('UILayoutBlog: the zones keep the reading order', async (context) => {
	const html = await render(context, 'skipLabel="Ir al texto"', everything)
	const order = ['Ir al texto', '<header>Top</header>', '<p>Body</p>', '<nav>Index</nav>', '<p>Next</p>', '<footer>End</footer>'].map((text) => html.indexOf(text))
	assert.ok(
		order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])),
		`the zones keep their order: ${order}`,
	)
})

test('UILayoutBlog: without the zones their elements are not painted', async (context) => {
	const bare = await render(context)
	assert.equal(tags(bare, /^<aside\b/).length, 0)
	assert.ok(!bare.includes('Index'))
	// The root, the zone of the content, the body and the content remain: no zones of the shell, no after.
	assert.equal(tags(bare, /^<div\b/).length, 4)
})

test('UILayoutBlog: the columns follow the aside and its side; below desktop there is one', async (context) => {
	const aside = zone('aside', '<nav>Index</nav>')
	for (const [attributes, zones, side] of [
		['', ''],
		['', aside, 'end'],
		['asideSide="start"', aside, 'start'],
		// Without the aside the side has nothing to place.
		['asideSide="start"', ''],
	]) {
		const body = classesOf(await render(context, attributes, zones), 'class="ui-layout-blog__body\\b')
		assert.deepEqual(
			body.filter((name) => name.startsWith('ui-layout-blog__body--')),
			side ? [`ui-layout-blog__body--aside-side-${side}`] : [],
			`${attributes} ${zones}`,
		)
		if (side) assert.ok(classesOf(await render(context, attributes, zones), '^<aside\\b').includes('ui-side-column'))
	}
	const rules = await sheetRules('components/public/Layout/Blog/style.css')
	const reading = 'minmax(0, var(--ui-container-size))'
	const wide = '(width >= 75rem)'
	assert.equal(styleOf(rules, '.ui-layout-blog__body')['grid-template-columns'], reading)
	assert.equal(styleAt(rules, wide, '.ui-layout-blog__body--aside-side-end')['grid-template-columns'], `${reading} var(--ui-page-aside-width)`)
	assert.equal(styleAt(rules, wide, '.ui-layout-blog__body--aside-side-start')['grid-template-columns'], `var(--ui-page-aside-width) ${reading}`)
	for (const [side, part, column] of [
		['end', 'aside', '2'],
		['start', 'aside', '1'],
		['start', 'content', '2'],
		['start', 'after', '2'],
	])
		assert.equal(styleAt(rules, wide, `.ui-layout-blog__body--aside-side-${side} > .ui-layout-blog__${part}`)['grid-column-start'], column, `${side} ${part}`)
	assert.equal(styleAt(rules, '(width < 75rem)', '.ui-layout-blog__aside').display, 'none')
})

test('UILayoutBlog: width and gutter set the reading column and its margin', async (context) => {
	for (const [attributes, width, gutter] of [
		['', 'md', 'md'],
		['width="lg" gutter="lg"', 'lg', 'lg'],
		['width="sm" gutter="none"', 'sm', 'none'],
	]) {
		const body = classesOf(await render(context, attributes), 'class="ui-layout-blog__body\\b')
		assert.ok(body.includes(`ui-container--width-${width}`), `${attributes}: width`)
		assert.ok(body.includes(`ui-container--gutter-${gutter}`), `${attributes}: gutter`)
	}
})

test('UILayoutBlog: sticky reaches the header zone of the shell', async (context) => {
	const header = zone('header', '<header>Top</header>')
	assert.ok(classesOf(await render(context, '', header), '^<div\\b').includes('ui-layout-default--sticky'))
	assert.ok(!classesOf(await render(context, 'bind:sticky="false"', header), '^<div\\b').includes('ui-layout-default--sticky'))
})

test('UILayoutBlog: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { layoutBlog: { class: 'site-shell', ui: { body: 'site-body', main: 'site-main', footer: 'site-footer' } } }
	const ui = "{ body: 'my-body', content: 'my-content', aside: 'my-aside', after: 'my-after', main: 'my-main', header: 'my-header' }"
	const html = await render(context, `data-shell="blog" class="mine" bind:ui="${ui}"`, everything, defaults)
	const root = tag(html, /^<div\b/)
	assert.equal(attribute(root, 'data-shell'), 'blog')
	assert.ok(classes(root).includes('site-shell') && classes(root).includes('mine') && classes(root).indexOf('site-shell') < classes(root).indexOf('mine'))
	for (const [marker, own] of [
		['my-body', 'ui-layout-blog__body'],
		['my-content', 'ui-layout-blog__content'],
		['my-aside', 'ui-layout-blog__aside'],
		['my-after', 'ui-layout-blog__after'],
		['my-main', 'ui-layout-default__main'],
		['my-header', 'ui-layout-default__header'],
		['site-footer', 'ui-layout-default__footer'],
	]) {
		assert.ok(classesOf(html, marker).includes(own), marker)
	}
	assert.ok(classesOf(html, 'my-body').includes('site-body') && classesOf(html, 'my-main').includes('site-main'))
})

test('UILayoutBlog: asideLabel folds the aside above the content, only where the aside column is gone', async (context) => {
	const aside = zone('aside', '<nav>Index</nav>')
	const folded = await render(context, 'asideLabel="En esta página"', aside)
	const details = tag(folded, /^<details\b/)
	assert.ok(classesOf(folded, '^<details\\b').includes('ui-layout-blog__collapsible'), details)
	assert.equal(styleAt(await sheetRules('components/public/Layout/Blog/style.css'), '(width >= 75rem)', '.ui-layout-blog__collapsible').display, 'none')
	assert.match(folded, /<summary[^>]*>[^<]*En esta página/)
	assert.equal((folded.match(/<nav>Index<\/nav>/g) ?? []).length, 2, 'the column and the fold')
	assert.ok(folded.indexOf('<details') < folded.indexOf('<p>Body</p>'), 'the fold comes before the content')
	for (const [attributes, zones] of [
		['', aside],
		['asideLabel="En esta página"', ''],
	])
		assert.equal(tags(await render(context, attributes, zones), /^<details\b/).length, 0, `${attributes} ${zones}`)
})
