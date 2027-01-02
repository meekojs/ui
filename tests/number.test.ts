import assert from 'node:assert/strict'
import { test } from 'node:test'

import { formatNumber, parseNumber, stepNumber } from '../src/app/utils/number.ts'

test('reads a number however it is written', () => {
	const cases: [text: string, value: null | number][] = [
		['12', 12],
		['1,5', 1.5],
		['1.5', 1.5],
		['0.125', 0.125],
		['1.500', 1500],
		['1.234.567,8', 1_234_567.8],
		['1,234.50', 1234.5],
		['1.234,50 €', 1234.5],
		['-3', -3],
		['−3', -3],
		['12,', 12],
		['-', null],
		['', null],
		['abc', null],
		['1e5', null],
		['5-3', null],
		[',5', 0.5],
		['- 3 kg', -3],
		['1 234,5', 1234.5],
		['1.234.567', 1_234_567],
		['12,34,567', 1_234_567],
		['0,009,99', null],
		['0,001250,50', null],
		['9,990,00', null],
		['1.250,50,5', null],
	]

	for (const [text, value] of cases) assert.equal(parseNumber(text), value, text)
})

test('what it shows can be read back', () => {
	for (const value of [0, -1234.5, 12_345.67]) assert.equal(parseNumber(formatNumber(value, 2)), value)
})

test('goes to the next step without leaving the limits', () => {
	const cases: [value: null | number, steps: number, rules: Parameters<typeof stepNumber>[2], next: number][] = [
		[1, 1, {}, 2],
		[7, 1, { step: 5 }, 10],
		[7, -1, { step: 5 }, 5],
		[0.2, 1, { step: 0.1 }, 0.3],
		[0.3, -1, { step: 0.1 }, 0.2],
		[10, 1, { max: 10 }, 10],
		[3, -10, { min: 1 }, 1],
		[null, 1, {}, 1],
		[null, 1, { min: 18 }, 18],
		[null, 1, { stepFrom: 2026 }, 2026],
		[null, -1, { stepFrom: 2026 }, 2026],
		[null, -10, { step: 5, stepFrom: 120 }, 120],
		[null, 1, { min: 1900, stepFrom: 2026 }, 2026],
		[null, -1, { min: 18, stepFrom: 5 }, 18],
		[null, 1, { max: 10, stepFrom: 50 }, 10],
		[2026, 1, { stepFrom: 2000 }, 2027],
	]

	for (const [value, steps, rules, next] of cases) assert.equal(stepNumber(value, steps, rules), next, `${value} ${steps}`)
})

test('in English the point is the one of the decimals', () => {
	const cases: [text: string, value: number][] = [
		['1,234.5', 1234.5],
		['1,234', 1234],
		['1.234', 1.234],
		['1.234,5', 1234.5],
		['0,5', 0.5],
	]

	for (const [text, value] of cases) assert.equal(parseNumber(text, 10, 'en'), value, text)
	assert.equal(formatNumber(1234.5, 2, 2, 'en'), '1,234.50')
})
