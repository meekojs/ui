import assert from 'node:assert/strict'
import { test } from 'node:test'

import { labList, labNumber, labNumbers, labRange, labRows } from '../playground/shared/utils/labSchema.ts'
import { choicesOf, emptyValueOf, itemsBetween, setItems, splitChosen, textOfValue, toggleItem, valueOfText } from '../src/app/utils/choices.ts'

test('reads what was chosen as a list', () => {
	const cases = [
		{ expected: ['a'], multiple: false, value: 'a' },
		{ expected: [''], multiple: false, value: '' },
		{ expected: ['a', 'b'], multiple: true, value: ['a', 'b'] },
		{ expected: [], multiple: true, value: '' },
	]

	const chosen = cases.map(({ multiple, value }) => choicesOf(value, multiple))

	assert.deepEqual(
		chosen,
		cases.map(({ expected }) => expected),
	)
})

test('puts first what was already chosen, in the order of the list', () => {
	const options = ['a', 'b', 'c', 'd'].map((value) => ({ label: value, value }))

	const { chosen, others } = splitChosen(options, ['d', 'b', 'gone'])

	assert.deepEqual(
		[chosen, others].map((list) => list.map(({ value }) => value)),
		[
			['b', 'd'],
			['a', 'c'],
		],
	)
})

test('gives those between two of them, in any direction, and only the last one if the other is gone', () => {
	const items = ['a', 'b', 'c', 'd']

	const results = [itemsBetween(items, 'b', 'd'), itemsBetween(items, 'c', 'a'), itemsBetween(items, 'b', 'b'), itemsBetween(items, 'gone', 'c')]

	assert.deepEqual(results, [['b', 'c', 'd'], ['a', 'b', 'c'], ['b'], ['c']])
})

test('adds an item or takes it away, without changing the list', () => {
	const items = ['a', 'b']

	const results = [toggleItem(items, 'c'), toggleItem(items, 'a')]

	assert.deepEqual({ items, results }, { items: ['a', 'b'], results: [['a', 'b', 'c'], ['b']] })
})

test('a list of a form only takes texts', () => {
	const read = labList()

	const values = [undefined, ['a'], 'a', ['a', 1]].map((given) => read(given).value)

	assert.deepEqual(values, [[], ['a'], undefined, undefined])
})

test('a range of a form takes two numbers in order, also as they were written', () => {
	const read = labRange()

	const values = [[1, 5], ['1,5', '3'], [5, 1], [1], [1, 2, 3], 'a', undefined].map((given) => read(given).value)

	assert.deepEqual(values, [[1, 5], [1.5, 3], undefined, undefined, undefined, undefined, undefined])
})

test('what is wrong in a row of a form goes to its own field', () => {
	const read = labRows({ amount: labNumber((amount) => amount === null && 'How many?') }, (rows) => rows.length === 0 && 'Add one.')

	assert.deepEqual(read([{ amount: '2' }]), { message: false, value: [{ amount: 2 }] })
	assert.deepEqual(read([{ amount: 1 }, { amount: null }]), { issues: [{ message: 'How many?', path: [1, 'amount'] }], message: false })
	assert.equal(read([]).message, 'Add one.')
	assert.equal(read('a').value, undefined)
})

test('adds or takes away several at once, and leaves the others', () => {
	assert.deepEqual(setItems(['a', 'x'], ['a', 'b'], true), ['x', 'a', 'b'])
	assert.deepEqual(setItems(['a', 'x'], ['a', 'b'], false), ['x'])
})

test('a value that goes through the HTML as a text comes back as it was', () => {
	const teams = [
		{ label: 'None', value: null },
		{ label: 'Design', value: 0 },
		{ label: 'Shop', value: 12 },
	]
	const states = [
		{ label: 'All', value: '' },
		{ label: 'Paid', value: 'paid' },
	]

	for (const { value } of teams) assert.equal(valueOfText(teams, textOfValue(value)), value)
	for (const { value } of states) assert.equal(valueOfText(states, textOfValue(value)), value)
})

test('nothing chosen is `null` among numbers, and an empty text among texts', () => {
	assert.deepEqual([emptyValueOf([{ label: 'Shop', value: 12 }]), emptyValueOf([{ label: 'Paid', value: 'paid' }]), valueOfText([{ label: 'Shop', value: 12 }], 'gone')], [null, '', null])
})

test('a list of numbers of a form also takes them as they were written', () => {
	const read = labNumbers()

	const values = [undefined, [7, 12], ['7', '12'], ['a'], '7', [null]].map((given) => read(given).value)

	assert.deepEqual(values, [[], [7, 12], [7, 12], undefined, undefined, undefined])
})
