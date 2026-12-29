import { signal, writableComputed } from '@meekojs/meeko'
import { test } from 'bun:test'
import assert from 'node:assert/strict'

import { useWrittenValue } from '../src/app/composables/useWrittenValue'

const setup = () => {
	const owner = signal<null | number>(null)
	const told: (null | number)[] = []
	const value = writableComputed(
		() => owner.value,
		(next) => {
			told.push(next)
			owner.value = next
		},
	)
	const field = useWrittenValue(value, {
		check: () => undefined,
		format: (number) => String(number ?? ''),
		parse: (text) => (Number.isNaN(Number(text)) ? null : Number(text)),
		refuse: (_, number) => (number === null ? 'wrong' : undefined),
	})
	return { field, owner, told }
}

test('forgetting a text that is not understood tells it to who has the value, although it is the same', () => {
	const { field, told } = setup()
	field.text.value = '1,2,3'

	field.forget()

	assert.equal(field.text.value, '')
	assert.equal(field.refused.value, undefined)
	assert.deepEqual(told, [null, null])
})

test('forgetting does not write over a value that somebody else has just given', () => {
	const { field, owner, told } = setup()
	field.text.value = '1,2,3'
	owner.value = 8

	field.forget()

	assert.equal(field.text.value, '8')
	assert.deepEqual(told, [null])
})
