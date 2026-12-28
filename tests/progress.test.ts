import assert from 'node:assert/strict'
import { test } from 'node:test'

import { formatPercent, readProgress } from '../src/app/utils/progress.ts'

test('keeps the value inside a max that can be painted', () => {
	const cases: [value: number | undefined, max: number, result: { max: number; value: number | undefined }][] = [
		[45, 100, { max: 100, value: 45 }],
		[-5, 100, { max: 100, value: 0 }],
		[60, 48, { max: 48, value: 48 }],
		[Number.POSITIVE_INFINITY, 100, { max: 100, value: 100 }],
		[undefined, 100, { max: 100, value: undefined }],
		[Number.NaN, 100, { max: 100, value: undefined }],
		[5, 0, { max: 100, value: 5 }],
		[5, -1, { max: 100, value: 5 }],
		[5, Number.NaN, { max: 100, value: 5 }],
		[5, Number.POSITIVE_INFINITY, { max: 100, value: 5 }],
	]

	for (const [value, max, result] of cases) assert.deepEqual(readProgress(value, max), result, `${value} of ${max}`)
})

test('says the percentage in Spanish, without reaching the end too soon', () => {
	const cases: [value: number, max: number, text: string][] = [
		[0, 100, '0 %'],
		[57, 100, '57 %'],
		[3, 5, '60 %'],
		[99.9, 100, '99 %'],
		[48, 48, '100 %'],
	]

	for (const [value, max, text] of cases) assert.equal(formatPercent(value, max).replace(/\s/g, ' '), text, `${value} of ${max}`)
})
