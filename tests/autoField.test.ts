import assert from 'node:assert/strict'
import { test } from 'node:test'

import { controlOf } from '../src/app/utils/autoField.ts'

test('chooses the control by the value that a field starts with', () => {
	const cases: [value: unknown, control: string][] = [
		[false, 'checkbox'],
		[true, 'checkbox'],
		[0, 'number'],
		[null, 'number'],
		[[], 'select'],
		[['design'], 'select'],
		['', 'input'],
		['2026-12-28', 'input'],
		[undefined, 'input'],
	]

	for (const [value, control] of cases) assert.equal(controlOf(value), control, JSON.stringify(value))
})
