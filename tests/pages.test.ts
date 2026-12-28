import assert from 'node:assert/strict'
import { test } from 'node:test'

import { clampPage, countPages, pageItems } from '../src/app/utils/pages.ts'

test('counts the last page even if it is not full', () => {
	const counts = [0, 1, 10, 11].map((total) => countPages(total, 10))

	assert.deepEqual(counts, [1, 1, 1, 2])
})

test('a page has at least one row', () => {
	const counts = [0, -5, Number.NaN, 0.5, Infinity].map((pageSize) => countPages(3, pageSize))

	assert.deepEqual(counts, [3, 3, 3, 3, 1])
})

test('goes to the closest page that exists', () => {
	const pages = [-3, 0, 2, 2.7, 9, Number.NaN].map((page) => clampPage(page, 4))

	assert.deepEqual(pages, [1, 1, 2, 2, 4, 1])
})

test('shows the ends and what is around the page', () => {
	const cases: [page: number, count: number, items: (null | number)[]][] = [
		[1, 1, [1]],
		[3, 7, [1, 2, 3, 4, 5, 6, 7]],
		[1, 8, [1, 2, 3, 4, 5, null, 8]],
		[4, 10, [1, 2, 3, 4, 5, null, 10]],
		[5, 10, [1, null, 4, 5, 6, null, 10]],
		[7, 10, [1, null, 6, 7, 8, 9, 10]],
		[10, 10, [1, null, 6, 7, 8, 9, 10]],
	]

	for (const [page, count, items] of cases) assert.deepEqual(pageItems(page, count), items, `page ${page} of ${count}`)
})

test('keeps as many buttons on every page', () => {
	const lengths = new Set(Array.from({ length: 20 }, (_, index) => pageItems(index + 1, 20).length))

	assert.deepEqual([...lengths], [7])
})
