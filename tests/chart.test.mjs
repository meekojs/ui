import assert from 'node:assert/strict'
import test from 'node:test'

import { areaPath, barGeometry, chartBands, chartBars, chartFormat, chartPoints, chartScale, cursorKey, indexAt, labelHidden, linePath, markerPath, niceStep, pieSlices, scalePercent, sectorPath, sliceAt, stackSeries } from '../dist/app/lib/data/chart.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => renderGroup(context, ['Chart', 'Disclosure', 'Table'], template, options)
const sheet = () => sheetRules('components/public/Chart/style.css')

const sales = "[{ m: 'Ene', a: 10, b: 4 }, { m: 'Feb', a: 30, b: 12 }, { m: 'Mar', a: 20, b: 8 }]"
const two = "[{ key: 'a', label: 'Ventas' }, { key: 'b', label: 'Gastos', color: 'success' }]"

test('the nice step is 1, 2 or 5 times a power of ten, the closest to the span divided by the count', () => {
	assert.equal(niceStep(100, 5), 20)
	assert.equal(niceStep(35, 5), 5)
	assert.equal(niceStep(1, 5), 0.2)
	assert.equal(niceStep(0.07, 5), 0.01)
	assert.equal(niceStep(19300, 5), 5000)
	assert.equal(niceStep(0, 5), 1)
})

test('the scale rounds its ends outward to the step, with exact ticks and 0 when asked', () => {
	assert.deepEqual(chartScale([3, 97], { zero: true }), { min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100] })
	assert.deepEqual(chartScale([12, 47]), { min: 10, max: 50, ticks: [10, 15, 20, 25, 30, 35, 40, 45, 50] })
	// No 0.30000000000000004: the ticks keep the decimals of the step.
	assert.deepEqual(chartScale([0.1, 0.9]).ticks, [0, 0.2, 0.4, 0.6, 0.8, 1])
	assert.deepEqual(chartScale([-12, 30], { zero: true }), { min: -20, max: 30, ticks: [-20, -10, 0, 10, 20, 30] })
	// Fixed ends stay; the ticks are the nice ones inside them.
	assert.deepEqual(chartScale([5, 60], { min: 0, max: 75 }), { min: 0, max: 75, ticks: [0, 20, 40, 60] })
	// No values, or all equal: the axis still has a span.
	assert.deepEqual(chartScale([]), { min: 0, max: 1, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] })
	assert.deepEqual(chartScale([5, 5]).min, 0)
	assert.deepEqual(chartScale([-4]).max, 0)
	assert.equal(scalePercent(25, { min: 0, max: 100 }), 25)
	assert.equal(scalePercent(150, { min: 0, max: 100 }), 100, 'clamped')
})

test('stacking piles the positive values up and the negative ones down, each from the end of its sign', () => {
	const stack = stackSeries([
		[10, -5, undefined],
		[4, -3, 6],
		[-2, 8, 1],
	])
	assert.deepEqual(stack[0], [[0, 10], [0, -5], undefined])
	assert.deepEqual(stack[1], [
		[10, 14],
		[-5, -8],
		[0, 6],
	])
	assert.deepEqual(stack[2], [
		[0, -2],
		[0, 8],
		[6, 7],
	])
})

test('bands, points and the paths of lines, areas and markers are on a box of 100, with gaps for missing values', () => {
	assert.deepEqual(
		chartBands(4).map((band) => band.center),
		[12.5, 37.5, 62.5, 87.5],
	)
	assert.deepEqual(chartPoints(3), [0, 50, 100])
	assert.deepEqual(chartPoints(1), [50])
	const top = [{ x: 0, y: 40 }, { x: 50, y: 10 }, undefined, { x: 100, y: 20 }]
	assert.equal(linePath(top), 'M0,40L50,10M100,20')
	const bottom = top.map((point) => point && { x: point.x, y: 100 })
	assert.equal(areaPath(top, bottom), 'M0,40L50,10L50,100L0,100ZM100,20L100,100Z')
	assert.equal(markerPath(top), 'M0,40h0M50,10h0M100,20h0')
})

test('grouped bars sit together around their category, and only the end of the value is round', () => {
	const scale = { min: -10, max: 30 }
	const bars = chartBars(
		[
			[20, -10],
			[10, undefined],
		],
		{ scale },
	)
	assert.equal(bars.length, 3, 'a missing value has no bar')
	const [first, negative, second] = bars
	assert.deepEqual([first.offset, second.offset], [-0.5, 0.5])
	assert.equal(first.band.size, 18.75)
	assert.deepEqual([first.from, first.to, first.end], [25, 75, 'top'])
	assert.deepEqual([negative.from, negative.to, negative.end], [25, 0, 'bottom'])
	const geometry = barGeometry(first)
	assert.equal(geometry.y, '25%')
	assert.equal(geometry.height, '50%')
	assert.match(geometry.style, /width: min\(18\.75%, var\(--ui-chart-bar-max-width\)\)/)
	assert.match(geometry.style, /x: calc\(25% \+ -0\.5 \* \(min\(18\.75%, var\(--ui-chart-bar-max-width\)\) \+ var\(--ui-chart-gap\)\)/)
	assert.match(geometry.style, /height: calc\(50% \+ var\(--ui-chart-bar-radius\)\); clip-path: inset\(0 0 var\(--ui-chart-bar-radius\) 0\)/)
	assert.match(barGeometry(negative).style, /y: calc\(75% - var\(--ui-chart-bar-radius\)\).*clip-path: inset\(var\(--ui-chart-bar-radius\) 0 0 0\)/)
	const horizontal = chartBars([[20]], { scale, orientation: 'horizontal' })[0]
	assert.equal(horizontal.end, 'end')
	assert.match(barGeometry(horizontal, 'horizontal').style, /^y: calc\(50% - min\(75%, var\(--ui-chart-bar-max-width\)\) \/ 2\); height: .*clip-path: inset\(0 0 0 var\(--ui-chart-bar-radius\)\)$/)
})

test('in a stack the outermost segment of each sign is round and the others leave the gap of the surface', () => {
	const bars = chartBars(
		[
			[10, 5],
			[5, -5],
		],
		{ scale: { min: -10, max: 20 }, stacked: true },
	)
	const at = (series, index) => bars.find((bar) => bar.series === series && bar.index === index)
	assert.deepEqual([at(0, 0).end, at(0, 0).gap], [undefined, true])
	assert.deepEqual([at(1, 0).end, at(1, 0).gap], ['top', false])
	// At the second category each sign has one segment, so both are round.
	assert.equal(at(0, 1).end, 'top')
	assert.equal(at(1, 1).end, 'bottom')
	assert.match(barGeometry(at(0, 0)).style, /y: calc\(\d+(\.\d+)?% \+ var\(--ui-chart-gap\)\); height: max\(0%, [\d.]+% - var\(--ui-chart-gap\)\)/)
})

test('a pie gives each positive value a slice clockwise from the top; a donut has a hole', () => {
	const slices = pieSlices([3, undefined, -2, 1])
	assert.deepEqual(
		slices.map((slice) => [slice.index, slice.share, slice.start, slice.end]),
		[
			[0, 0.75, 0, 270],
			[3, 0.25, 270, 360],
		],
	)
	assert.match(slices[0].path, /^M50,50L50,0A50,50 0 1 1 0,50Z$/)
	assert.equal(sliceAt(slices, 300).index, 3)
	assert.equal(sliceAt(slices, -10).index, 3)
	assert.match(pieSlices([1, 1], true)[0].path, /A30,30 0 0 0 /)
	// A whole circle is two arcs.
	assert.equal((sectorPath(0, 360, 50).match(/A/g) ?? []).length, 2)
	assert.deepEqual(pieSlices([0, -1]), [])
})

test('the labels of the categories thin out by powers of two below each width', () => {
	assert.deepEqual(
		Array.from({ length: 4 }, (_, index) => labelHidden(index, 4)),
		[undefined, undefined, undefined, undefined],
	)
	// 14 points: 13 fit when wide, so one of every 2; one of every 4 below the medium width.
	const fourteen = Array.from({ length: 14 }, (_, index) => labelHidden(index, 14))
	assert.deepEqual(fourteen.slice(0, 5), [undefined, 'all', 'chart-medium', 'all', undefined])
	assert.equal(labelHidden(8, 14), undefined)
})

test('the formats follow the locale: numbers, dates in UTC, and anything else as text', () => {
	const es = chartFormat('es', { style: 'currency', currency: 'EUR', notation: 'compact' }, { month: 'short', day: 'numeric' })
	assert.equal(es.value(14100).replace(/\s/g, ' '), '14 mil €')
	assert.equal(es.x(new Date('2026-11-02T00:00:00Z')), '2 nov')
	assert.equal(es.x('Ene'), 'Ene')
	assert.equal(es.share(0.25).replace(/\s/g, ' '), '25 %')
	assert.equal(chartFormat('en').x(new Date('2026-11-02T00:00:00Z')), 'Nov 2, 2026')
	assert.equal(chartFormat('en', undefined, { minimumFractionDigits: 1 }).x(3), '3.0')
})

test('the cursor goes through the categories with the arrows, Home and End, and the pointer finds the nearest', () => {
	assert.equal(cursorKey('ArrowRight', undefined, 3), 0)
	assert.equal(cursorKey('ArrowLeft', undefined, 3), 2)
	assert.equal(cursorKey('ArrowRight', 2, 3), 2, 'it stops at the end')
	assert.equal(cursorKey('ArrowUp', 0, 3), 0)
	assert.equal(cursorKey('End', 0, 3), 2)
	assert.equal(cursorKey('Home', 2, 3), 0)
	assert.equal(cursorKey('a', 1, 3), undefined)
	assert.equal(indexAt(0.6, 4, false), 2, 'the band under the pointer')
	assert.equal(indexAt(0.6, 3, true), 1, 'the nearest point')
	assert.equal(indexAt(1.4, 3, true), 2)
	assert.equal(indexAt(0.5, 0, true), undefined)
})

test('right to left: the left and right arrows swap and the pointer measures from the right, the other keys do not change', () => {
	assert.equal(cursorKey('ArrowLeft', undefined, 3, true), 0, 'the first category is at the right, so the left arrow goes on from it')
	assert.equal(cursorKey('ArrowLeft', 0, 3, true), 1)
	assert.equal(cursorKey('ArrowRight', 1, 3, true), 0)
	assert.equal(cursorKey('ArrowRight', 0, 3, true), 0, 'it stops at the first one')
	assert.equal(cursorKey('ArrowLeft', 2, 3, true), 2, 'and at the last one')
	assert.equal(cursorKey('ArrowRight', undefined, 3, true), 2)
	assert.equal(cursorKey('ArrowDown', 0, 3, true), 1)
	assert.equal(cursorKey('ArrowUp', 1, 3, true), 0)
	assert.equal(cursorKey('Home', 2, 3, true), 0)
	assert.equal(cursorKey('End', 0, 3, true), 2)
	assert.equal(cursorKey('ArrowLeft', 1, 3, false), 0, 'left to right keeps its sense')
	assert.equal(indexAt(0.6, 4, false, true), 1, 'a band at 60 % from the left is the second from the right')
	assert.equal(indexAt(0.9, 3, true, true), 0, 'the nearest point is the first, at the right')
	assert.equal(indexAt(-0.5, 3, true, true), 2)
})

test('UIChart renders bars on the server: an image with a summary, axes, grid, legend and a table of the data', async (context) => {
	const html = await page(context, `<UIChart x="m" bind:data="${sales}" bind:series="${two}" />`)
	const figure = tag(html, /^<figure/)
	assert.ok(classes(figure).includes('ui-chart--orientation-vertical'))
	const container = styleOf(await sheet(), '.ui-chart:is(.ui-chart--orientation-vertical, .ui-chart--orientation-horizontal)')
	assert.deepEqual([container['container-type'], container.width], ['inline-size', '100%'], 'as wide as its container, which its labels query')
	const frame = tag(html, /role="img"/)
	assert.equal(attribute(frame, 'aria-label'), 'Gráfico de barras de Ventas y Gastos: 3 categorías, de 4 a 30')
	// Not a stop of Tab before hydration: without JavaScript there is no cursor to move.
	assert.equal(attribute(frame, 'tabindex'), undefined)
	// Two series of three values: six bars, each with the color of its series and the cap of its width.
	const bars = tags(html, /^<rect[^>]*--ui-chart-series/)
	assert.equal(bars.length, 6)
	assert.match(attribute(bars[0], 'style'), /^--ui-chart-series: var\(--ui-chart-1\); x: calc\(/)
	assert.match(attribute(bars[3], 'style'), /^--ui-chart-series: var\(--ui-chart-success\);/)
	assert.ok(classes(bars[0]).includes('ui-chart__bar'))
	assert.equal(styleOf(await sheet(), '.ui-chart__bar').rx, 'var(--ui-chart-bar-radius)')
	// The value axis from 0 to 30 by 5, with a line of the grid per tick and the baseline at 0.
	assert.equal(tags(html, /^<line[^>]*ui-chart__grid/).length, 7)
	assert.match(html, /<line x1="0%" x2="100%" y1="100%" y2="100%" class="[^"]*ui-chart__baseline/)
	assert.match(html, /<span style="top: 0%"[^>]*>30<\/span>/)
	// The labels of the categories are placed from the start of the axis (the right in RTL) and centered on the point.
	assert.match(html, /<span style="inset-inline-start: 16\.667%"[^>]*data-align="center"[^>]*>Ene<\/span>/)
	// The legend names both series; the tooltip only exists after hydration.
	assert.match(html, /<li style="--ui-chart-series: var\(--ui-chart-1\)"[^>]*>\s*<span aria-hidden="true"[^>]*><\/span>\s*Ventas<\/li>/)
	assert.doesNotMatch(html, /ui-mark-tooltip/)
	assert.match(html, /<p aria-live="polite" class="ui-sr-only"><\/p>/)
	// The table in a closed <details>, with a header per series and the values formatted.
	assert.match(html, /<details[^>]*><summary[^>]*>Ver datos/)
	assert.doesNotMatch(tag(html, /^<details/), /\sopen/)
	assert.match(html, /<th role="columnheader"[^>]*>\s*<span>Categoría<\/span>/)
	assert.match(html, /<th role="rowheader"[^>]*>\s*<span>Feb<\/span>\s*<\/th><td[^>]*>\s*<span>30<\/span>\s*<\/td><td[^>]*>\s*<span>12<\/span>/)
})

test('with forced colors the swatches of the legend keep the color of their series', async () => {
	const swatch = (await sheet()).find(({ selector, media }) => selector === '.ui-chart__swatch' && media === '(forced-colors: active)')
	assert.equal(swatch.declarations['forced-color-adjust'], 'none', 'the color is what names the series')
})

test('UIChart writes its numbers with its own locale, which can differ from the one of the app', async (context) => {
	const money = "bind:valueFormat=\"{ style: 'currency', currency: 'BOB' }\""
	const own = await page(context, `<UIChart locale="es-BO" ${money} x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.match(own, />Bs\s?30,00</)
	const app = await page(context, `<UIChart ${money} x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.doesNotMatch(app, />Bs/)
})

test('the values of a horizontal chart thin out like the categories, so narrow charts do not overlap them', async (context) => {
	const horizontal = await page(context, `<UIChart orientation="horizontal" x="m" bind:data="${sales}" bind:series="${two}" />`)
	const values = tags(horizontal, /^<span style="inset-inline-start: /)
	assert.ok(values.length > 4)
	const hides = (markup) => attribute(markup, 'data-hidden') !== undefined
	assert.ok(!hides(values[0]), 'the first value always shows')
	assert.equal(attribute(values[1], 'data-hidden'), 'chart-medium', 'the next one hides below the medium width')
	const hidden = (await sheet()).find(({ selector }) => selector === ".ui-chart__x-axis > [data-hidden='chart-medium']")
	assert.equal(hidden.declarations.display, 'none')
})

test('UIChart serves right to left with the same drawing: the plot is mirrored by CSS and its labels are placed with logical insets', async (context) => {
	for (const template of [`<UIChart x="m" bind:data="${sales}" bind:series="${two}" />`, `<UIChart type="line" x="m" bind:data="${sales}" bind:series="${two}" />`, `<UIChart orientation="horizontal" x="m" bind:data="${sales}" bind:series="${two}" />`]) {
		const html = await page(context, template)
		// One drawing for both directions: only the <svg> of the plot flips, with the individual property of the transform.
		const plots = tags(html, /^<svg[^>]*ui-chart__svg/)
		assert.equal(plots.length, 1)
		const rules = await sheet()
		assert.equal(styleOf(rules, '.ui-chart:not(.ui-chart--orientation-radial) > .ui-chart__frame > .ui-chart__plot > .ui-chart__svg:dir(rtl)').scale, '-1 1', template)
		// No physical side in the labels: nothing to rewrite for RTL.
		assert.doesNotMatch(html, /style="(?:[^"]*; )?(?:left|right):/, template)
		// Where a label sits on its point depends on the direction: it centers and aligns by itself.
		for (const align of ['center', 'end']) assert.ok(styleOf(rules, `.ui-chart__x-axis > [data-align='${align}']:dir(rtl)`).translate, align)
		// A negative number keeps its sign at the left: each label takes its own direction.
		assert.equal(styleOf(rules, '.ui-chart__tick')['unicode-bidi'], 'plaintext', template)
	}
	const horizontal = await page(context, `<UIChart orientation="horizontal" x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.match(horizontal, /<span style="inset-inline-start: 0%"[^>]*>0<\/span>/, 'the values of a horizontal chart start at the start of the axis')
	assert.match(horizontal, /<span style="top: 16\.667%"/, 'its categories stay at their height')
	// A pie is a circle, drawn clockwise: nothing of it is mirrored.
	const pie = await page(context, `<UIChart type="pie" x="m" bind:data="${sales}" bind:series="[{ key: 'a', label: 'Ventas' }]" />`)
	assert.ok(classes(tag(pie, /^<figure/)).includes('ui-chart--orientation-radial'), 'the rule that mirrors leaves it out')
	// The sample of the legend of a line is flipped like the lines, so that its dash starts from the same side.
	const lines = await page(context, `<UIChart type="line" x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.ok(classes(tag(lines, /^<svg[^>]*viewBox="0 0 16 8"/)).includes('ui-chart__key'))
	assert.equal(styleOf(await sheet(), '.ui-chart__key:dir(rtl)').scale, '-1 1')
})

test('UIChart draws lines with a dash and a marker shape per series, and stacked areas between their ends', async (context) => {
	const lines = await page(context, `<UIChart type="line" x="m" bind:data="${sales}" bind:series="${two}" />`)
	const paths = tags(lines, /^<path d="M0,[^"hH]*"/)
	assert.equal(paths.length, 2)
	assert.ok(!classes(paths[0]).some((name) => name.includes('dash')))
	assert.ok(classes(paths[1]).includes('ui-chart__line--dash-2'))
	const rules = await sheet()
	assert.equal(styleOf(rules, '.ui-chart__line--dash-2')['stroke-dasharray'], 'var(--ui-chart-dash-2)')
	assert.ok(
		tags(lines, /h0M/).some((markup) => classes(markup).includes('ui-chart__marker--square')),
		'the second series has square markers',
	)
	assert.match(tag(lines, /role="img"/), /Gráfico de líneas/)
	// A line does not start at 0: its axis fits the data.
	assert.match(lines, />4<\/span>|>5<\/span>/)
	assert.doesNotMatch(lines, /ui-chart__baseline/)
	const areas = await page(context, `<UIChart type="area" stacked x="m" bind:data="${sales}" bind:series="${two}" />`)
	const fills = tags(areas, /^<path d="M[^"]*Z"/)
	assert.equal(fills.length, 2)
	// The second area lies on the first: its bottom is the top of the first one.
	assert.ok(classes(fills[0]).includes('ui-chart__area'))
	assert.equal(styleOf(rules, '.ui-chart__area')['fill-opacity'], 'var(--ui-chart-area-opacity)')
	assert.match(areas, /Gráfico de áreas/)
})

test('UIChart pie and donut: a slice per positive value, a legend per category and the share in the table', async (context) => {
	const html = await page(context, `<UIChart type="pie" donut x="m" bind:data="${sales}" bind:series="[{ key: 'a', label: 'Ventas' }]" xLabel="Mes" />`)
	assert.equal(attribute(tag(html, /role="img"/), 'aria-label'), 'Gráfico de anillo de Ventas: 3 partes, total 60')
	assert.ok(classes(tag(html, /^<figure/)).includes('ui-chart--orientation-radial'))
	assert.equal(styleOf(await sheet(), '.ui-chart--orientation-radial').width, 'fit-content')
	assert.equal(tags(html, /^<path d="M[^"]*A30,30/).length, 3)
	assert.equal(tags(html, /^<li /).length, 3)
	assert.match(html, /<span>Mes<\/span>/)
	assert.match(html, /<span>50\s%<\/span>/)
})

test('UIChart horizontal puts the categories beside the plot; label, legend, grid and table can be turned off', async (context) => {
	const html = await page(context, `<UIChart orientation="horizontal" x="m" label="Ventas por mes" bind:legend="false" bind:grid="false" bind:table="false" bind:data="${sales}" bind:series="${two}" size="lg" bind:ui="{ plot: 'my-plot' }" />`)
	assert.equal(attribute(tag(html, /role="img"/), 'aria-label'), 'Ventas por mes')
	assert.match(html, /<span style="top: 16\.667%"[^>]*>Ene<\/span>/)
	const rules = await sheet()
	const category = styleOf(rules, '.ui-chart--orientation-horizontal > .ui-chart__frame > .ui-chart__y-axis > .ui-chart__tick')
	assert.equal(category['text-overflow'], 'ellipsis', 'a long category is cut')
	assert.ok(classes(tag(html, /^<figure/)).includes('ui-chart--size-lg') && classes(tag(html, /my-plot/)).includes('ui-chart__plot'))
	assert.equal(styleOf(rules, '.ui-chart--size-lg > .ui-chart__frame > .ui-chart__plot').height, 'var(--ui-chart-height-lg)')
	assert.doesNotMatch(html, /<ul|<details|ui-chart__grid/)
	assert.match(attribute(tags(html, /^<rect[^>]*--ui-chart-series/)[0], 'style'), /; y: calc\(/)
})

test('UIChart without data is named as such and offers no table', async (context) => {
	const html = await page(context, `<UIChart x="m" bind:data="[]" bind:series="${two}" />`)
	assert.equal(attribute(tag(html, /role="img"/), 'aria-label'), 'Gráfico sin datos')
	assert.doesNotMatch(html, /<details/)
})

const noValues = "[{ m: 'Ene', a: null }, { m: 'Feb' }]"

for (const [name, template] of [
	['bars without rows', `<UIChart x="m" bind:data="[]" bind:series="${two}" />`],
	['lines whose rows have no value', `<UIChart type="line" x="m" bind:data="${noValues}" bind:series="${two}" />`],
	['a pie without rows', `<UIChart type="pie" x="m" bind:data="[]" bind:series="[{ key: 'a', label: 'Ventas' }]" />`],
]) {
	test(`UIChart with ${name} shows the empty text instead of axes, grid, legend and table`, async (context) => {
		const html = await page(context, template)
		assert.match(html, />Sin datos</)
		assert.doesNotMatch(html, /<svg|<details|<ul|<line/)
		assert.doesNotMatch(html, /aria-busy/)
	})
}

test('UIChart empty text can be changed with emptyText, and the empty snippet replaces it', async (context) => {
	const text = await page(context, `<UIChart x="m" bind:data="[]" bind:series="${two}" emptyText="Aún no hay ventas" />`)
	assert.match(text, />Aún no hay ventas</)
	const custom = await page(context, `<UIChart x="m" bind:data="[]" bind:series="${two}" emptyText="Aún no hay ventas"><snippet name="empty"><p id="own">Importa tus ventas</p></snippet></UIChart>`)
	assert.match(custom, /<p id="own">Importa tus ventas<\/p>/)
	assert.doesNotMatch(custom, /Aún no hay ventas|Sin datos/)
})

test('UIChart with data ignores the empty texts', async (context) => {
	const html = await page(context, `<UIChart x="m" bind:data="${sales}" bind:series="${two}" emptyText="Aún no hay ventas" />`)
	assert.doesNotMatch(html, /Aún no hay ventas|Sin datos/)
})

for (const [name, data] of [
	['with data', sales],
	['without data', '[]'],
]) {
	test(`UIChart loading ${name} is busy and shows a skeleton over a plot of the same height, without axes, legend or table`, async (context) => {
		const html = await page(context, `<UIChart loading x="m" bind:data="${data}" bind:series="${two}" />`)
		assert.equal(attribute(tag(html, /^<figure/), 'aria-busy'), 'true')
		assert.equal(attribute(tag(html, /role="img"/), 'aria-label'), 'Cargando')
		assert.equal(tags(html, /ui-chart__loading/).length, 1, 'one skeleton')
		const rules = await sheet()
		assert.match(styleOf(rules, '.ui-chart__loading').animation, /^ui-skeleton-pulse /)
		assert.ok(rules.some(({ selector, media, declarations }) => selector === '.ui-chart__loading' && media === '(prefers-reduced-motion: reduce)' && declarations.animation === 'none'))
		assert.ok(classes(tag(html, /^<figure/)).includes('ui-chart--size-md'))
		assert.doesNotMatch(html, /Sin datos|<svg|<details|<ul|<line/)
	})
}

test('UIChart loading keeps the size of the plot and does not draw the skeleton once loaded', async (context) => {
	const small = await page(context, `<UIChart loading size="lg" x="m" bind:data="[]" bind:series="${two}" />`)
	assert.ok(classes(tag(small, /^<figure/)).includes('ui-chart--size-lg'))
	const loaded = await page(context, `<UIChart x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.doesNotMatch(loaded, /ui-chart__loading|aria-busy/)
})

test('UIChart plot lets the page scroll vertically on touch', async (context) => {
	const html = await page(context, `<UIChart x="m" bind:data="${sales}" bind:series="${two}" />`)
	assert.ok(tags(html, /ui-chart__plot/).length)
	assert.equal(styleOf(await sheet(), '.ui-chart__plot')['touch-action'], 'pan-y')
})

test('ui.defaults.chart gives class, ui and size, and is validated', async (context) => {
	const defaults = { chart: { class: 'app-chart', size: 'sm', ui: { legend: 'app-legend' } } }
	validateDefaults(defaults)
	const html = await page(context, `<UIChart x="m" bind:data="${sales}" bind:series="${two}" />`, { defaults })
	assert.ok(classes(tag(html, /^<figure/)).includes('app-chart'))
	assert.ok(classes(tag(html, /^<ul/)).includes('app-legend'))
	assert.ok(classes(tag(html, /^<figure/)).includes('ui-chart--size-sm'))
	assert.throws(() => validateDefaults({ chart: { orientation: 'horizontal' } }), /unknown option defaults\.chart\.orientation/)
})
