import assert from 'node:assert/strict'
import { test } from 'node:test'

import { sortRows } from '../src/app/utils/sortRows.ts'

const sort = (values: readonly UITableValue[], direction: UITableDirection) => sortRows(values, (value) => value, direction)

test('sorts each type of value, with the empty ones last in both directions', () => {
	const [january, february] = [new Date('2026-01-01'), new Date('2026-02-01')]
	const invalid = new Date('mañana')
	const cases: [values: UITableValue[], asc: UITableValue[], desc: UITableValue[]][] = [
		[
			[10, null, 2],
			[2, 10, null],
			[10, 2, null],
		],
		[
			['Versión 10', '', 'Versión 2'],
			['Versión 2', 'Versión 10', ''],
			['Versión 10', 'Versión 2', ''],
		],
		[
			['zorro', 'árbol'],
			['árbol', 'zorro'],
			['zorro', 'árbol'],
		],
		[
			[february, invalid, january],
			[january, february, invalid],
			[february, january, invalid],
		],
		[
			[true, false],
			[false, true],
			[true, false],
		],
	]

	for (const [values, asc, desc] of cases) {
		assert.deepEqual(sort(values, 'asc'), asc)
		assert.deepEqual(sort(values, 'desc'), desc)
	}
})

test('leaves the equal ones as they came', () => {
	const rows = [
		{ id: 1, state: 'b' },
		{ id: 2, state: 'a' },
		{ id: 3, state: 'b' },
	]

	const ids = sortRows(rows, ({ state }) => state, 'desc').map(({ id }) => id)

	assert.deepEqual(ids, [1, 3, 2])
})
