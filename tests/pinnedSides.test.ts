import assert from 'node:assert/strict'
import { test } from 'node:test'

import { pinnedSides, reachOf } from '../src/app/utils/pinnedSides.ts'

test('a side stays in sight only if the other columns can still be read, and the name of the row goes first', () => {
	const cases = [
		{ end: 60, expected: { end: true, start: true }, name: 'both fit', start: 150, view: 341 },
		{ end: 120, expected: { end: false, start: true }, name: 'only one of them', start: 150, view: 341 },
		{ end: 60, expected: { end: true, start: false }, name: 'a very long name', start: 300, view: 341 },
		{ end: 0, expected: { end: false, start: true }, name: 'without actions', start: 150, view: 341 },
		{ end: 60, expected: { end: true, start: false }, name: 'without a column that names the row', start: 0, view: 341 },
	]

	for (const { end, expected, name, start, view } of cases) assert.deepEqual(pinnedSides(view, start, end), expected, name)
})

test('what covers a row goes as far as it is seen, and never out of the table', () => {
	assert.equal(reachOf(341, [40, 150, 100, 200], 1), 341)
	assert.equal(reachOf(500, [40, 150, 100, 200], 1), 450)
})
