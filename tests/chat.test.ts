import assert from 'node:assert/strict'
import { test } from 'node:test'

import { chatDayName, chatTime, countChatArrivals, firstChatRowBelow, groupChatRows, groupReactions, isChatSendKey } from '../src/app/utils/chat.ts'
import { createTexts } from '../src/app/utils/createTexts.ts'

const texts = createTexts()

const now = Date.parse('2026-12-28T15:00:00Z')

test('a day is named from today, in the zone that is asked for', () => {
	const cases: [time: string, timeZone: string, name: string][] = [
		['2026-12-28T00:30:00Z', 'UTC', 'Hoy'],
		['2026-12-28T00:30:00Z', 'America/La_Paz', 'Ayer'],
		['2026-12-27T23:00:00Z', 'UTC', 'Ayer'],
		['2026-12-21T12:00:00Z', 'UTC', 'Lunes, 21 de diciembre'],
		['2025-12-21T12:00:00Z', 'UTC', 'Domingo, 21 de diciembre de 2025'],
	]

	for (const [time, timeZone, name] of cases) assert.equal(chatDayName(time, now, timeZone, texts), name, `${time} in ${timeZone}`)
})

test('a short name of a day has no day of the week, and its month is cut', () => {
	const cases: [time: string, name: string][] = [
		['2026-12-28T00:30:00Z', 'Hoy'],
		['2026-12-21T12:00:00Z', '21 dic'],
		['2025-12-21T12:00:00Z', '21 dic 2025'],
	]

	for (const [time, name] of cases) assert.equal(chatDayName(time, now, 'UTC', texts, true), name, time)
})

test('an hour is written with 24 hours, and nothing for what is not a time', () => {
	const cases: [time: string, timeZone: string, text: string][] = [
		['2026-12-28T00:05:00Z', 'UTC', '00:05'],
		['2026-12-28T18:30:00Z', 'America/La_Paz', '14:30'],
		['mañana', 'UTC', ''],
	]

	for (const [time, timeZone, text] of cases) assert.equal(chatTime(time, timeZone), text, `${time} in ${timeZone}`)
})

test('messages of one author go together until the day, the author or a pause of five minutes says otherwise', () => {
	const rows = [
		{ at: '2026-12-27T23:58:00Z', who: 'ana' },
		{ at: '2026-12-27T23:59:00Z', who: 'ana' },
		{ at: '2026-12-28T00:00:00Z', who: 'ana' },
		{ at: '2026-12-28T00:05:00Z', who: 'ana' },
		{ at: '2026-12-28T00:11:00Z', who: 'ana' },
		{ at: '2026-12-28T00:11:00Z', who: 'me' },
		{ at: undefined, who: 'me' },
		{ at: '2026-12-28T00:12:00Z', who: undefined },
		{ at: '2026-12-28T00:12:00Z', who: undefined },
	]

	const grouped = groupChatRows(rows, { authorOf: ({ who }) => who, now, texts, timeOf: ({ at }) => at, timeZone: 'UTC' })

	assert.deepEqual(
		grouped.map(({ continued, day }) => day ?? (continued ? 'continued' : 'new')),
		['Ayer', 'continued', 'Hoy', 'continued', 'new', 'new', 'continued', 'new', 'new'],
	)
})

test('counts what came after the last row that was seen', () => {
	const cases: [seen: string, keys: string, arrivals: number | undefined][] = [
		['', 'abc', 3],
		['', '', 0],
		['abc', 'abc', 0],
		['abc', 'abcde', 2],
		['abc', 'xyabc', 0],
		['abc', 'xyabcd', 1],
		['abt', 'abr', 1],
		['abc', 'xyz', undefined],
		['abc', '', undefined],
	]

	for (const [seen, keys, arrivals] of cases) assert.equal(countChatArrivals([...seen], [...keys]), arrivals, `${seen} to ${keys}`)
})

test('the same emoji from several is seen once, in the order they came', () => {
	const reactions = [
		{ author: 'Ana', emoji: '👍' },
		{ author: 'Pablo', emoji: '🙏' },
		{ author: 'Eva', emoji: '👍' },
	]

	assert.deepEqual(groupReactions(reactions), [
		{ authors: ['Ana', 'Eva'], emoji: '👍' },
		{ authors: ['Pablo'], emoji: '🙏' },
	])
})

test('finds the first row in sight', () => {
	const bottoms = [10, 40, 90, 120]
	const cases: [top: number, place: number][] = [
		[0, 0],
		[10, 1],
		[89, 2],
		[119, 3],
		[500, 4],
	]

	for (const [top, place] of cases)
		assert.equal(
			firstChatRowBelow(bottoms.length, (row) => bottoms[row]!, top),
			place,
			`from ${top}`,
		)
})

test('Enter sends, except with Shift, with a finger or while a text is composed', () => {
	const cases: [event: Parameters<typeof isChatSendKey>[0], isTouch: boolean, sends: boolean][] = [
		[{ key: 'Enter', shiftKey: false }, false, true],
		[{ key: 'Enter', shiftKey: true }, false, false],
		[{ key: 'Enter', shiftKey: false }, true, false],
		[{ isComposing: true, key: 'Enter', shiftKey: false }, false, false],
		[{ key: 'Enter', keyCode: 229, shiftKey: false }, false, false],
		[{ key: 'a', shiftKey: false }, false, false],
	]

	for (const [event, isTouch, sends] of cases) assert.equal(isChatSendKey(event, isTouch), sends, JSON.stringify({ ...event, isTouch }))
})
