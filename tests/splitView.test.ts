import assert from 'node:assert/strict'
import { test } from 'node:test'

import { draggedSize, splitVariable, storedSizeScript } from '../src/app/utils/splitView.ts'

test('a dragged bar changes the size in proportion, within its limits', () => {
	const cases: [size: number, distance: number, total: number, expected: number][] = [
		[50, 0, 800, 50],
		[50, 80, 800, 60],
		[50, -80, 800, 40],
		[50, 9999, 800, 80],
		[50, -9999, 800, 20],
		[50, 10, 0, 50],
	]

	for (const [size, distance, total, expected] of cases) assert.equal(draggedSize(size, distance, total, { max: 80, min: 20 }), expected, `${size} by ${distance}`)
})

test('any key gives a valid CSS property', () => {
	const cases: [key: string, expected: string][] = [
		['mail', '--split-mail'],
		['cerebro:textos', '--split-cerebro-textos'],
		['a b;}c', '--split-a-b--c'],
	]

	for (const [key, expected] of cases) assert.equal(splitVariable(key), expected, key)
})

test('the script of the head sets only a remembered number', () => {
	const cases: [stored: null | string, expected: string | undefined][] = [
		['35.5', '35.5%'],
		[null, undefined],
		['"35"', undefined],
		['not json', undefined],
	]

	for (const [stored, expected] of cases) {
		const set = new Map<string, string>()
		const run = new Function('localStorage', 'document', storedSizeScript('split:mail', '--split-mail'))
		run({ getItem: () => stored }, { documentElement: { style: { setProperty: (name: string, value: string) => set.set(name, value) } } })
		assert.equal(set.get('--split-mail'), expected, String(stored))
	}
})

test('the script of the head cannot be closed by a key', () => {
	assert.doesNotMatch(storedSizeScript('</script>', '--split-x'), /<\/script/)
})
