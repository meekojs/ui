// What only the CSS decides, on the sheets of `src/` without an app (tests/helpers/sheets-page.mjs).
import assert from 'node:assert/strict'
import test from 'node:test'

import { skipUnlessChromium } from './helpers/browser.mjs'
import { openSheets } from './helpers/sheets-page.mjs'

test('the lists of a prose have their markers, and one without them keeps none', async (context) => {
	const page = await openSheets(context, '<div class="meeko-ui-prose"><ul id="disc"><li>a<ul id="circle"><li>b<ul id="square"><li>c</li></ul></li></ul></li></ul><ol id="decimal"><li>a</li></ol><ul><li id="none"><input type="checkbox" disabled> a</li></ul></div>')
	for (const id of ['disc', 'circle', 'square', 'decimal', 'none']) assert.equal(await page.locator(`#${id}`).evaluate((list) => globalThis.getComputedStyle(list).listStyleType), id)
})

test('the dot between two facts of an entry never hangs from a line', async (context) => {
	const facts = '<div class="ui-blog-meta" style="width: 120px"><span>Ana Torres</span><time>12 de mayo de 2026</time><span>5 min</span></div>'
	const page = await openSheets(context, facts)
	const { dots, clipped } = await page.locator('.ui-blog-meta').evaluate((line) => {
		const { left } = line.getBoundingClientRect()
		return {
			dots: [...line.children].map((fact) => ({ first: fact.getBoundingClientRect().left === left, before: globalThis.getComputedStyle(fact, '::before').content, after: globalThis.getComputedStyle(fact, '::after').content })),
			clipped: globalThis.getComputedStyle(line).overflowX,
		}
	})
	assert.ok(
		dots.slice(1).some(({ first }) => first),
		'the line breaks in this width',
	)
	for (const { after } of dots) assert.equal(after, 'none')
	assert.equal(dots[0].before, 'none')
	for (const { before } of dots.slice(1)) assert.match(before, /·/)
	assert.equal(clipped, 'clip', 'the dot of a fact that opens a line is outside of the box')
})

/** What a forced palette (Windows high contrast) drops when it is only a background, and the color that has to say it. */
const forced = [
	['the chosen tab', '<div class="ui-tabs"><div class="ui-tabs__list"><button class="ui-tabs__tab" aria-selected="true">Uno<span id="probe" class="ui-tabs__indicator"></span></button></div></div>', 'Highlight'],
	['the current link of a segmented navigation', '<nav class="ui-navigation-tabs ui-navigation-tabs--layout-segmented"><a id="probe" class="ui-navigation-tabs__link" href="#" aria-current="page">Uno</a></nav>', 'SelectedItem'],
	['a pressed button', '<button id="probe" class="ui-button tone-neutral ui-variant-outline" aria-pressed="true">Uno</button>', 'SelectedItem'],
	['the bar of a progress', '<div class="ui-progress ui-progress--size-md"><div id="probe" class="ui-progress__indicator" style="width: 40%"></div></div>', 'Highlight'],
	['the current step', '<ol class="ui-steps ui-steps--size-md"><li class="ui-steps__item" data-status="current"><span id="probe" class="ui-steps__indicator">1</span></li></ol>', 'SelectedItem'],
	['a bar of a list', '<ul class="ui-bar-list ui-bar-list--variant-solid"><li class="ui-bar-list__item"><span class="ui-bar-list__bar"><span id="probe" class="ui-bar-list__indicator" style="width: 40%"></span></span></li></ul>', 'Highlight'],
	['the line between two steps of a trace', '<div class="ui-trace"><span id="probe" class="ui-trace__line"></span></div>', 'CanvasText'],
	['the line of a finished step', '<ol class="ui-steps ui-steps--size-md"><li class="ui-steps__item" data-status="complete"><span id="probe" class="ui-steps__connector"></span></li></ol>', 'CanvasText'],
]
test('what a background says is still seen in a forced palette', { skip: skipUnlessChromium('forced colors are emulated') }, async (context) => {
	const page = await openSheets(context, '', { forcedColors: 'active' })
	for (const [name, html, color] of forced) {
		const [actual, expected] = await page.evaluate(
			([markup, system]) => {
				globalThis.document.body.innerHTML = markup + `<i id="expected" style="forced-color-adjust: none; background: ${system}"></i>`
				return ['probe', 'expected'].map((id) => globalThis.getComputedStyle(globalThis.document.getElementById(id)).backgroundColor)
			},
			[html, color],
		)
		assert.equal(actual, expected, name)
	}
})

const table = (density) => `<div class="ui-component ui-table ui-table--density-${density}"><table role="table" class="ui-table__table"><caption class="ui-table__caption"><span>Proyectos</span></caption><tbody><tr><td class="ui-table__cell"><span>Web</span></td></tr></tbody></table></div>`
const captions = [
	['alone', table('normal')],
	['with compact cells', table('compact')],
	['alone in a card', `<section class="ui-card ui-card--padding-lg"><div class="ui-card__body">${table('normal')}</div></section>`],
	['with a text in a card', `<section class="ui-card ui-card--padding-lg"><div class="ui-card__body"><p>Texto</p>${table('normal')}</div></section>`],
]
test('the caption of a table starts where its cells do', async (context) => {
	const page = await openSheets(context, captions.map(([, html]) => html).join(''))
	const starts = await page.locator('table').evaluateAll((tables) => tables.map((element) => ['caption', 'td'].map((name) => element.querySelector(`${name} span`).getBoundingClientRect().left)))
	for (const [index, [caption, cell]] of starts.entries()) assert.equal(caption, cell, captions[index][0])
})

test('the code keeps its order in a page that goes from right to left', async (context) => {
	const page = await openSheets(context, '<div dir="rtl"><pre class="ui-component ui-diff"><span class="ui-diff__line">/a</span></pre><p>x <code class="ui-component ui-code">/a</code> <code dir="rtl">/a</code></p></div>')
	/** Whether the slash, the first character, is painted before the letter. */
	const inOrder = await page.locator('.ui-diff__line, code').evaluateAll((elements) =>
		elements.map((element) => {
			const at = (start) => {
				const range = globalThis.document.createRange()
				range.setStart(element.firstChild, start)
				range.setEnd(element.firstChild, start + 1)
				return range.getBoundingClientRect().left
			}
			return at(0) < at(1)
		}),
	)
	assert.deepEqual(inOrder, [true, true, false])
})

test('the edge of an index is one line, without gaps between its links', async (context) => {
	const page = await openSheets(context, '<nav class="ui-component ui-table-of-contents"><ul class="ui-table-of-contents__list"><li><a class="ui-table-of-contents__link" href="#a">Uno</a></li><li><a class="ui-table-of-contents__link" href="#b">Dos</a></li></ul></nav>')
	const [first, second] = await page.locator('a').evaluateAll((links) => links.map((link) => ({ top: link.getBoundingClientRect().top, bottom: link.getBoundingClientRect().bottom, radius: globalThis.getComputedStyle(link).borderStartStartRadius })))
	assert.equal(first.bottom, second.top)
	assert.equal(first.radius, '0px')
})

test('a content at the left or the right of its trigger keeps its distance in both directions', async (context) => {
	const page = await openSheets(
		context,
		['ltr', 'rtl']
			.flatMap((dir) => ['left', 'right'].map((side) => ({ dir, side, id: `${dir}-${side}` })))
			.map(({ dir, side, id }) => `<div dir="${dir}" style="padding: 20px 200px"><button popovertarget="${id}">Abrir</button><div id="${id}" popover="manual" class="ui-component ui-popover ui-popover--role-tooltip ui-popover--placement-${side}" style="--popover-offset: 6px">Ayuda</div></div>`)
			.join(''),
		{ reducedMotion: 'reduce' },
	)
	const gaps = await page.locator('button').evaluateAll((buttons) =>
		buttons.map((button) => {
			const content = button.nextElementSibling
			button.click()
			const [trigger, box] = [button.getBoundingClientRect(), content.getBoundingClientRect()]
			return [content.id, Math.round(content.id.endsWith('left') ? trigger.left - box.right : box.left - trigger.right)]
		}),
	)
	assert.deepEqual(Object.fromEntries(gaps), { 'ltr-left': 6, 'ltr-right': 6, 'rtl-left': 6, 'rtl-right': 6 })
})

test('the shortcut of a menu item is at the end of the row in both directions', async (context) => {
	const item = '<div class="ui-menu__item" style="width: 200px"><span class="ui-menu__label">Renombrar</span><kbd class="ui-menu__shortcut">F2</kbd></div>'
	const page = await openSheets(context, `<div dir="ltr">${item}</div><div dir="rtl">${item}</div>`)
	const [ltr, rtl] = await page.locator('.ui-menu__item').evaluateAll((rows) =>
		rows.map((row) => {
			const [box, label, keys] = [row, ...row.children].map((element) => element.getBoundingClientRect())
			return globalThis.getComputedStyle(row).direction === 'rtl' ? { edge: keys.left - box.left, gap: label.left - keys.right } : { edge: box.right - keys.right, gap: keys.left - label.right }
		}),
	)
	assert.equal(ltr.gap, 16)
	assert.deepEqual(rtl, ltr)
})

test('a soft neutral control and the hover of a ghost one are seen on every neutral surface', async (context) => {
	const surfaces = ['ui-surface-raised', 'ui-surface-neutral', '']
	const page = await openSheets(context, ['light', 'dark'].map((theme) => surfaces.map((surface) => `<div data-theme="${theme}" class="${surface}" style="background-color: var(--ui-surface)"><span class="ui-variant-soft tone-neutral">Aa</span></div>`).join('')).join(''))
	const same = await page.locator('[data-theme] > span').evaluateAll((spans) => spans.filter((span) => globalThis.getComputedStyle(span).backgroundColor === globalThis.getComputedStyle(span.parentElement).backgroundColor).map((span) => `${span.parentElement.dataset.theme} ${span.parentElement.className}`))
	assert.deepEqual(same, [])
})
