import assert from 'node:assert/strict'
import { test } from 'node:test'

import { type CodeFormat, parseCode } from '../src/app/utils/code.ts'

test('reads a code however it is written', () => {
	const cases: [text: string, format: CodeFormat, code: string][] = [
		['123456', {}, '123456'],
		['123 456', {}, '123456'],
		['123-456', {}, '123456'],
		['Tu código es 123456.', {}, '123456'],
		['12345678', {}, '123456'],
		['12a', {}, '12'],
		['', {}, ''],
		['1234', { length: 4 }, '1234'],
		['a7k-92q', { letters: true }, 'A7K92Q'],
		['a7k9-2q4m', { length: 8, letters: true }, 'A7K92Q4M'],
	]

	for (const [text, format, code] of cases) assert.equal(parseCode(text, format), code, text)
})
