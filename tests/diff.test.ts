import assert from 'node:assert/strict'
import { test } from 'node:test'

import { diffTexts, MAX_DIFF_LENGTH, MAX_DIFF_LINES, splitLines } from '../src/app/utils/diff.ts'

const SIGNS = { added: '+', removed: '-', same: ' ' } as const

/** Each line with its sign and the changed words in brackets; a stretch out of sight is only how many lines it has. */
const read = (before: string, after: string, context?: number) => diffTexts(before, after, context === undefined ? {} : { context })!.flatMap(({ cells, hidden }) => (hidden ? [`… ${hidden}`] : cells.map(({ line }) => SIGNS[line.kind] + line.parts.map(({ changed, text }) => (changed ? `[${text}]` : text)).join(''))))

test('says which lines are removed and added', () => {
	const cases: [name: string, before: string, after: string, expected: string[]][] = [
		['equal', 'a\nb', 'a\nb', []],
		['both empty', '', '', []],
		['only added', '', 'a\nb', ['+a', '+b']],
		['only removed', 'a\nb', '', ['-a', '-b']],
		['added in the middle', 'a\nc', 'a\nb\nc', [' a', '+b', ' c']],
		['removed in the middle', 'a\nb\nc', 'a\nc', [' a', '-b', ' c']],
		['mixed, with what is removed first', 'uno\ndos\ntres', 'uno\ncuatro\ncinco\ntres', [' uno', '-dos', '+cuatro', '+cinco', ' tres']],
		['other line breaks', 'a\r\nb\r\n', 'a\nb', []],
		['no last break', 'a\n', 'a', []],
	]

	for (const [name, before, after, expected] of cases) assert.deepEqual(read(before, after), expected, name)
})

test('marks the words that change inside a line', () => {
	const cases: [before: string, after: string, expected: string[]][] = [
		['El envío tarda dos días.', 'El envío tarda tres días.', ['-El envío tarda [dos] días.', '+El envío tarda [tres] días.']],
		['const total = 10', 'const total = 10 + tax', ['-const total = 10', '+const total = 10[ + tax]']],
		['Hola a todos', 'Precio: Bs 40', ['-Hola a todos', '+Precio: Bs 40']],
	]

	for (const [before, after, expected] of cases) assert.deepEqual(read(before, after), expected)
})

test('keeps the long equal stretches out of sight', () => {
	const text = (changed: number) => Array.from({ length: 20 }, (_, place) => (place === changed ? 'x' : `${place}`)).join('\n')

	assert.deepEqual(read(text(-1), text(10), 1), ['… 9', ' 9', '-10', '+x', ' 11', '… 8'])
	assert.deepEqual(read(text(-1), text(2), 1).slice(0, 4), [' 0', ' 1', '-2', '+x'])
})

test('puts each pair in its row, and an equal line in both columns', () => {
	const [chunk] = diffTexts('a\nb\nc', 'a\nx\ny\nc', { view: 'split' })!

	assert.deepEqual(
		chunk!.cells.map(({ number, row, side }) => `${side} ${row} ${number}`),
		['before 1 1', 'after 1 1', 'before 2 2', 'after 2 2', 'after 3 3', 'before 4 3', 'after 4 4'],
	)
})

test('does not compare a text that is too long', () => {
	assert.equal(diffTexts('a\n'.repeat(MAX_DIFF_LINES + 1), ''), undefined)
	assert.equal(diffTexts('a'.repeat(MAX_DIFF_LENGTH + 1), ''), undefined)
})

test('marks the words of the first changes, and not those of a whole long text', () => {
	const text = (word: string) => Array.from({ length: 3000 }, (_, place) => `${place} the line of ${word} ${'with the same end '.repeat(5)}`).join('\n')

	const added = diffTexts(text('before'), text('after'))!.flatMap(({ cells }) => cells.filter(({ line }) => line.kind === 'added'))

	assert.ok(added[0]!.line.parts.some(({ changed }) => changed))
	assert.ok(added.at(-1)!.line.parts.every(({ changed }) => !changed))
})

test('takes two texts with nothing in common as removed and added, without looking for more', () => {
	const text = (prefix: string) => Array.from({ length: MAX_DIFF_LINES }, (_, place) => prefix + place).join('\n')

	const cells = diffTexts(text('a'), text('b'))![0]!.cells

	assert.equal(cells.filter(({ line }) => line.kind === 'removed').length, MAX_DIFF_LINES)
	assert.equal(cells.length, 2 * MAX_DIFF_LINES)
})

test('splits a text in lines', () => {
	assert.deepEqual(splitLines('a\r\n\r\nb\n'), ['a', '', 'b'])
	assert.deepEqual(splitLines(''), [])
})
