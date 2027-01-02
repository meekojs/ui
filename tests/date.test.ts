import assert from 'node:assert/strict'
import { test } from 'node:test'

import { addMonths, clipRange, type DateMode, describeWeek, endOfMonth, formatDate, isYearGuessed, keepBetween, listWeeks, maskDate, parseDate, startOfWeek } from '../src/app/utils/date.ts'
import { maskAdded } from '../src/app/utils/maskAdded.ts'
import { listTimes, maskTime, parseTime } from '../src/app/utils/time.ts'

const TODAY = '2026-12-27'

test('reads a date however it is written, and leaves what is not one', () => {
	const cases: [text: string, mode: DateMode, value: string][] = [
		['27/12/2026', 'date', '2026-12-27'],
		['5-3-26', 'date', '2026-03-05'],
		['5.3.95', 'date', '1995-03-05'],
		['27122026', 'date', '2026-12-27'],
		['5/3', 'date', '2026-03-05'],
		['2026-12-27', 'date', '2026-12-27'],
		['31/02/2026', 'date', '31/02/2026'],
		['mañana', 'date', 'mañana'],
		['', 'date', ''],
		['1/12/2026 - 27/12/2026', 'range', '2026-12-01/2026-12-27'],
		['27/12/2026 – 01/12/2026', 'range', '2026-12-01/2026-12-27'],
		['1/12/2026 al 5/12/2026', 'range', '2026-12-01/2026-12-05'],
		['27/12/2026', 'range', '27/12/2026'],
		['27/12 – 05/01', 'range', '2026-12-27/2027-01-05'],
		['27/11/2027 – 05/12', 'range', '2027-11-27/2027-12-05'],
		['1/12 al 27/12/2025', 'range', '2025-12-01/2025-12-27'],
		['28/12 al 3/1/2026', 'range', '2025-12-28/2026-01-03'],
		['27/12/2026 930', 'datetime', '2026-12-27T09:30'],
		['2026-12-27T09:30', 'datetime', '2026-12-27T09:30'],
		['27/12/2026', 'datetime', '27/12/2026'],
		['27/12/2026 9:30 pm', 'datetime', '2026-12-27T21:30'],
		['27 12 2026 930', 'datetime', '2026-12-27T09:30'],
		['27/12 9:30', 'datetime', '2026-12-27T09:30'],
		['12/2026', 'month', '2026-12'],
		['5-26', 'month', '2026-05'],
		['5 95', 'month', '1995-05'],
		['122026', 'month', '2026-12'],
		['5', 'month', '2026-05'],
		['2026-12', 'month', '2026-12'],
		['2026/5', 'month', '2026-05'],
		['13/2026', 'month', '13/2026'],
		['27/12/2026', 'month', '27/12/2026'],
		['12/202', 'month', '12/202'],
		['diciembre', 'month', 'diciembre'],
		['', 'month', ''],
	]

	for (const [text, mode, value] of cases) assert.equal(parseDate(text, mode, TODAY), value, `${mode}: ${text}`)
})

test('a date without a year is told from one that has it', () => {
	const cases: [text: string, mode: DateMode, isGuessed: boolean][] = [
		['15/01', 'date', true],
		['15/01/2026', 'date', false],
		['15/01/26', 'date', false],
		['2026-01-15', 'date', false],
		['mañana', 'date', false],
		['', 'date', false],
		['15/01 09:30', 'datetime', true],
		['15/01/2026 09:30', 'datetime', false],
		['27/12 – 05/01', 'range', true],
		['1/12 al 27/12/2025', 'range', false],
		['12', 'month', true],
		['12/2026', 'month', false],
		['13', 'month', false],
		['', 'month', false],
	]

	for (const [text, mode, isGuessed] of cases) assert.equal(isYearGuessed(text, mode), isGuessed, `${mode}: ${text}`)
})

test('ends a month on its last day', () => {
	const cases: [day: string, end: string][] = [
		['2026-12-27', '2026-12-31'],
		['2026-02-01', '2026-02-28'],
		['2028-02-29', '2028-02-29'],
	]

	for (const [day, end] of cases) assert.equal(endOfMonth(day), end)
})

test('leaves of a range what is between the limits', () => {
	const cases: [range: string, min: string | undefined, max: string | undefined, left: string][] = [
		['2026-12-01/2026-12-31', undefined, undefined, '2026-12-01/2026-12-31'],
		['2026-12-01/2026-12-31', '2026-12-10', undefined, '2026-12-10/2026-12-31'],
		['2026-12-01/2026-12-31', undefined, '2026-12-27', '2026-12-01/2026-12-27'],
		['2026-11-01/2026-11-30', '2026-12-10', undefined, ''],
	]

	for (const [range, min, max, left] of cases) assert.equal(clipRange(range, min, max), left)
})

test('what it shows can be read back', () => {
	const cases: [value: string, mode: DateMode][] = [
		['2026-12-27', 'date'],
		['2026-12-01/2026-12-27', 'range'],
		['2026-12-27T09:30', 'datetime'],
		['2026-12', 'month'],
	]

	for (const [value, mode] of cases) assert.equal(parseDate(formatDate(value, mode), mode, TODAY), value)
})

test('puts what goes between the numbers while they are written', () => {
	const cases: [digits: string, mode: DateMode, text: string][] = [
		['27122026', 'date', '27/12/2026'],
		['0112202627122026', 'range', '01/12/2026 – 27/12/2026'],
		['271220260930', 'datetime', '27/12/2026 09:30'],
		['122026', 'month', '12/2026'],
	]

	for (const [digits, mode, text] of cases) {
		const written = [...digits].reduce((before, digit) => maskDate(before + digit, mode), '')
		assert.equal(written, text)
	}
})

test('leaves alone what is corrected in the middle', () => {
	const cases: [before: string, next: string, text: string][] = [
		['27/1', '27/12', '27/12'],
		['27/12', '27/122', '27/12/2'],
		['27/12/2026', '2712/2026', '2712/2026'],
		['2712/2026', '212/2026', '212/2026'],
		['7/12/2026', '17/12/2026', '17/12/2026'],
	]

	for (const [before, next, text] of cases) assert.equal(maskAdded(maskDate, before, next), text, `${before} → ${next}`)
})

test('goes to the last day when the month is shorter', () => {
	const cases: [day: string, count: number, next: string][] = [
		['2026-01-31', 1, '2026-02-28'],
		['2024-02-29', 12, '2025-02-28'],
		['2026-12-27', 1, '2027-01-27'],
		['2026-01-15', -1, '2025-12-15'],
	]

	for (const [day, count, next] of cases) assert.equal(addMonths(day, count), next)
})

test('shows six weeks from Monday that cover the month', () => {
	const weeks = listWeeks('2026-02-10')

	assert.deepEqual([weeks.length, weeks[0]?.[0], weeks[5]?.[6]], [6, '2026-01-26', '2026-03-08'])
})

test('reads an hour however it is written, and leaves what is not one', () => {
	const cases: [text: string, value: string][] = [
		['9', '09:00'],
		['930', '09:30'],
		['2145', '21:45'],
		['9.30', '09:30'],
		['9h30', '09:30'],
		['09:30:00', '09:30'],
		['9:30 pm', '21:30'],
		['12 a. m.', '00:00'],
		['25:00', '25:00'],
		['12:3', '12:3'],
		['', ''],
	]

	for (const [text, value] of cases) assert.equal(parseTime(text), value, text)
})

test('puts the colon of an hour once it is whole', () => {
	const cases: [text: string, masked: string][] = [
		['123', '123'],
		['1230', '12:30'],
		['930', '9:30'],
		['12:3', '12:3'],
	]

	for (const [text, masked] of cases) assert.equal(maskTime(text), masked)
})

test('lists the hours between two', () => {
	assert.deepEqual(listTimes(30, '09:00', '10:15'), ['09:00', '09:30', '10:00'])
	assert.equal(listTimes().length, 48)
})

test('a date is written, read and masked as each language does', () => {
	const cases: [locale: string, date: string, range: string, digits: string][] = [
		['es', '27/12/2026', '01/12/2026 – 27/12/2026', '27122026'],
		['en', '12/27/2026', '12/01/2026 – 12/27/2026', '12272026'],
		['en-GB', '27/12/2026', '01/12/2026 – 27/12/2026', '27122026'],
		['de', '27.12.2026', '01.12.2026 – 27.12.2026', '27122026'],
		['sv', '2026-12-27', '2026-12-01 – 2026-12-27', '20261227'],
	]

	for (const [locale, text, range, digits] of cases) {
		assert.equal(formatDate('2026-12-27', 'date', locale), text)
		assert.equal(formatDate('2026-12-01/2026-12-27', 'range', locale), range)
		for (const written of [text, digits, '2026-12-27']) assert.equal(parseDate(written, 'date', TODAY, locale), '2026-12-27', `${locale}: ${written}`)
		assert.equal(parseDate(range, 'range', TODAY, locale), '2026-12-01/2026-12-27')
		assert.equal(
			[...digits].reduce((before, digit) => maskDate(before + digit, 'date', locale), ''),
			text,
		)
		assert.equal(
			[...digits, ...digits].reduce((before, digit) => maskDate(before + digit, 'range', locale), ''),
			`${text} – ${text}`,
		)
	}
})

test('the week starts on Monday, or on Sunday where it is so', () => {
	const cases: [locale: string, first: string][] = [
		['es', '2026-12-21'],
		['es-MX', '2026-12-20'],
		['en', '2026-12-20'],
		['en-GB', '2026-12-21'],
		['pt-BR', '2026-12-20'],
	]

	for (const [locale, first] of cases) assert.equal(startOfWeek('2026-12-26', locale), first, locale)
})

test('a week is named by its month, or by the two that it goes through', () => {
	const cases: [first: string, last: string, locale: string, name: string][] = [
		['2027-01-04', '2027-01-10', 'es', 'enero de 2027'],
		['2027-02-01', '2027-02-07', 'en', 'February 2027'],
		['2027-01-25', '2027-02-01', 'es', 'ene 2027 – feb 2027'],
		['2026-12-28', '2027-01-03', 'es', 'dic 2026 – ene 2027'],
		['2026-12-27', '2027-01-02', 'en', 'Dec 2026 – Jan 2027'],
	]

	for (const [first, last, locale, name] of cases) assert.equal(describeWeek(first, last, locale), name)
})

test('what is out of the limits is left at the nearest one', () => {
	const cases: [value: string, min: string | undefined, max: string | undefined, kept: string][] = [
		['2027-01-05', '2027-01-06', '2027-01-20', '2027-01-06'],
		['2027-01-25', '2027-01-06', '2027-01-20', '2027-01-20'],
		['2027-01-10', '2027-01-06', undefined, '2027-01-10'],
		['2026-11', '2026-12', '2027-02', '2026-12'],
	]

	for (const [value, min, max, kept] of cases) assert.equal(keepBetween(value, min, max), kept)
})
