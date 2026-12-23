// What only the CSS decides, on the sheets of `src/` without an app (tests/helpers/sheets-page.mjs).
import assert from 'node:assert/strict'
import test from 'node:test'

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
