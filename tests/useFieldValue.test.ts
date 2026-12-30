import type { FormField } from '@meekojs/meeko/framework'

import { signal } from '@meekojs/meeko'
import { test } from 'bun:test'
import assert from 'node:assert/strict'

import { useFieldValue } from '../src/app/composables/useFieldValue'

/** Of a field, a control only needs its name and its value here. */
const setup = <T extends null | string | undefined>(initial: T, nullable = false) => {
	const own = signal<null | string | undefined>(initial)
	const field = { name: 'plan', value: own } as unknown as FormField<null | string | undefined>
	const model = signal('')
	return {
		model,
		own,
		value: useFieldValue(
			() => field,
			model,
			() => nullable,
		),
	}
}

test('what is chosen goes to the field and to the model, which tells it', () => {
	const { model, own, value } = setup('free')

	value.value = 'team'

	assert.deepEqual([own.value, model.value], ['team', 'team'])
})

test('a field that is emptied from outside is shown empty, and not with what was chosen before', () => {
	const { own, value } = setup<null | string>('free')
	value.value = 'team'

	own.value = null

	assert.equal(value.value, '')
})

test('an empty text is saved as the field expects', () => {
	const cases: [name: string, initial: null | string | undefined, nullable: boolean, saved: null | string][] = [
		['a text', 'free', false, ''],
		['one that was missing', undefined, false, ''],
		['one that was null', null, false, null],
		['one that says that it can be null', 'free', true, null],
	]
	for (const [name, initial, nullable, saved] of cases) {
		const { own, value } = setup(initial, nullable)
		value.value = 'team'
		value.value = ''
		assert.equal(own.value, saved, name)
	}
})
