import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readChange } from '../src/app/utils/change.ts'

test('says how much a number changed, and which way', () => {
	const cases: [value: number, previous: null | number, direction: string | undefined, text?: string][] = [
		[112.5, 100, 'up', '12,5 %'],
		[92, 100, 'down', '8 %'],
		[100, 100, 'same', '0 %'],
		[0, 0, 'same', '0 %'],
		[0, 40, 'down', '100 %'],
		[100_001, 100_000, 'same', '0 %'],
		// From a loss to a smaller one is better, although both are below zero.
		[-50, -100, 'up', '50 %'],
		[5, 0, undefined],
		[5, null, undefined],
		[Number.NaN, 100, undefined],
	]

	for (const [value, previous, direction, text] of cases) {
		const change = readChange(value, previous)
		assert.deepEqual([change?.direction, change?.text.replace(/\s/g, ' ')], [direction, text], `${value} from ${previous}`)
	}
})
