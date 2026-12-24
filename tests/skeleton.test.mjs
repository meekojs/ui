import assert from 'node:assert/strict'
import test from 'node:test'

import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template) => render(context, ['Skeleton'], template)
const sheet = () => sheetRules('components/public/Skeleton/style.css')

/** The opening tags of the bars inside a skeleton. */
const bars = (html) => [...html.matchAll(/<span[^>]*>/g)].map(([tag]) => tag)

test('UISkeleton is one status region named by the loading message, with three hidden bars of full width', async (context) => {
	const html = await page(context, '<UISkeleton />')
	const root = element(html, 'div')
	assert.equal(root.attributes.role, 'status')
	assert.equal(root.attributes['aria-label'], 'Cargando')
	assert.equal(bars(html).length, 3)
	for (const bar of bars(html)) assert.match(bar, /aria-hidden="true"/)
	assert.ok(bars(html).every((bar) => bar.includes('ui-skeleton__line--width-full')))
})

test('UISkeleton label names the region, and the widths pick the width of each bar', async (context) => {
	const html = await page(context, `<UISkeleton label="Cargando pedidos" bind:lines="2" bind:widths="['long', 'short']" />`)
	assert.equal(element(html, 'div').attributes['aria-label'], 'Cargando pedidos')
	const [first, second] = bars(html)
	assert.match(first, /ui-skeleton__line--width-long/)
	assert.match(second, /ui-skeleton__line--width-short/)
})

test('a decorative UISkeleton is hidden from assistive technology: no role, no name', async (context) => {
	const html = await page(context, '<UISkeleton decorative label="ignorada" />')
	const root = element(html, 'div')
	assert.equal(root.attributes['aria-hidden'], 'true')
	assert.equal(root.attributes.role, undefined)
	assert.equal(root.attributes['aria-label'], undefined)
	assert.equal(bars(html).length, 3)
})

for (const [shape, look] of [
	['circle', 'var(--ui-radius-full)'],
	['rect', 'var(--ui-radius-md)'],
]) {
	test(`UISkeleton shape ${shape} is a single block whatever the lines`, async (context) => {
		const html = await page(context, `<UISkeleton shape="${shape}" bind:lines="5" />`)
		assert.equal(bars(html).length, 1)
		assert.ok(element(html, 'span').classes.includes(`ui-skeleton__line--shape-${shape}`))
		assert.equal(styleOf(await sheet(), `.ui-skeleton__line--shape-${shape}`)['border-radius'], look)
		assert.equal(element(html, 'div').attributes.role, 'status')
	})
}

test('UISkeleton shape text is the default and keeps the lines', async (context) => {
	const html = await page(context, '<UISkeleton shape="text" bind:lines="2" />')
	assert.equal(bars(html).length, 2)
	assert.ok(element(html, 'span').classes.includes('ui-skeleton__line'))
	const rules = await sheet()
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-skeleton__line')['border-radius'], 'var(--ui-radius-sm)')
	assert.ok(rules.some(({ selector, media, declarations }) => selector === '.ui-skeleton__line' && media === '(prefers-reduced-motion: reduce)' && declarations.animation === 'none'))
})

/** The opening tags of the line boxes of `shape="line"`: the spans that hold a bar. */
const rows = (html) => [...html.matchAll(/<span[^>]*>(?=\s*<span)/g)].map(([tag]) => tag)

test('UISkeleton shape line is one line box of 1lh with the bar centered inside and no gap', async (context) => {
	const html = await page(context, '<UISkeleton shape="line" class="w-40 text-sm" />')
	const [row] = rows(html)
	assert.equal(rows(html).length, 1)
	assert.match(row, /ui-skeleton__row/)
	const rules = await sheet()
	const box = styleOf(rules, '.ui-skeleton__row')
	assert.deepEqual([box.height, box['align-items']], ['1lh', 'center'])
	assert.match(row, /aria-hidden="true"/)
	assert.equal(bars(html).length, 2)
	const root = element(html, 'div')
	assert.ok(root.classes.includes('ui-skeleton--shape-line'))
	assert.equal(styleOf(rules, '.ui-skeleton--shape-line').gap, '0')
	assert.ok(root.classes.includes('w-40'))
	// The bar is three quarters of its line box, not the fixed height of a `text` line, so the lines of a small text do not merge.
	const { height, 'max-height': limit } = styleOf(rules, '.ui-skeleton--shape-line .ui-skeleton__line')
	assert.deepEqual([height, limit], ['0.75lh', '100%'])
})

test('UISkeleton shape line with lines draws that many 1lh boxes, so three lines are as tall as three lines of text', async (context) => {
	const html = await page(context, `<UISkeleton shape="line" bind:lines="3" bind:widths="['full', 'long', 'short']" />`)
	assert.equal(rows(html).length, 3)
	const bar = bars(html).filter((tag) => !tag.includes('ui-skeleton__row'))
	assert.match(bar[1], /ui-skeleton__line--width-long/)
	assert.match(bar[2], /ui-skeleton__line--width-short/)
})

test('UISkeleton shape text keeps its fixed bars and gap', async (context) => {
	const html = await page(context, '<UISkeleton shape="text" />')
	assert.equal(rows(html).length, 0)
	assert.ok(!element(html, 'div').classes.includes('ui-skeleton--shape-line'))
	const rules = await sheet()
	assert.equal(styleOf(rules, '.ui-skeleton').gap, 'var(--ui-space-3)')
	assert.equal(styleOf(rules, '.ui-skeleton__line').height, 'var(--ui-space-4)')
})

for (const heightClass of ['h-6', 'size-8', 'md:h-6', 'h-(--row-height)']) {
	test(`UISkeleton with ${heightClass} on its root is one bar that fills it, not three lines that overflow`, async (context) => {
		const html = await page(context, `<UISkeleton class="${heightClass} w-48" />`)
		assert.equal(bars(html).length, 1)
		const bar = element(html, 'span').classes
		assert.ok(bar.includes('ui-skeleton__line--fill'))
		assert.equal(styleOf(await sheet(), '.ui-skeleton__line--fill').height, '100%')
	})
}

test('UISkeleton with a height in ui.base is one bar too', async (context) => {
	const html = await page(context, `<UISkeleton bind:ui="{ base: 'h-6' }" />`)
	assert.equal(bars(html).length, 1)
})

test('UISkeleton with a height and an explicit lines keeps the lines it was told', async (context) => {
	const html = await page(context, '<UISkeleton class="h-24" bind:lines="3" />')
	assert.equal(bars(html).length, 3)
	assert.ok(element(html, 'span').classes.includes('ui-skeleton__line--width-full') && !element(html, 'span').classes.includes('ui-skeleton__line--fill'))
})

test('UISkeleton without a height keeps its three lines even with other classes', async (context) => {
	const html = await page(context, '<UISkeleton class="w-48 hover:bg-ui-control max-h-40 min-h-10" />')
	assert.equal(bars(html).length, 3)
})
