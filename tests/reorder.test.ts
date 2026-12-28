import assert from 'node:assert/strict'
import { test } from 'node:test'

import { moveItem, placeAt } from '../src/app/utils/reorder.ts'

test('moves one to another place and keeps the order of the others', () => {
	const cases: [from: number, to: number, expected: string][] = [
		[0, 2, 'bcad'],
		[3, 0, 'dabc'],
		[1, 1, 'abcd'],
		[0, 3, 'bcda'],
	]

	for (const [from, to, expected] of cases) assert.equal(moveItem([...'abcd'], from, to).join(''), expected, `${from} to ${to}`)
})

test('a dragged row takes the place of those it passes by more than half', () => {
	const sizes = [40, 40, 100, 40]
	const cases: [from: number, distance: number, to: number][] = [
		[0, 0, 0],
		[0, 19, 0],
		[0, 20, 1],
		[0, 89, 1],
		[0, 90, 2],
		[0, 9999, 3],
		[3, -49, 3],
		[3, -50, 2],
		[3, -9999, 0],
	]

	for (const [from, distance, to] of cases) assert.equal(placeAt(sizes, from, distance), to, `${from} by ${distance}`)
})
