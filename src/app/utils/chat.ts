import type { UIMessageReaction } from '../types/chat'
import type { UITexts } from '../types/messages'

import { dateFormat, DEFAULT_LOCALE } from './intl'

/** Messages of the same author closer than this read as one turn. */
const GROUP_WITHIN = 5 * 60_000

const DAY = 24 * 60 * 60_000

const formats = {
	day: { day: '2-digit', month: '2-digit', year: 'numeric' },
	long: { day: 'numeric', month: 'long', weekday: 'long' },
	longWithYear: { day: 'numeric', month: 'long', weekday: 'long', year: 'numeric' },
	short: { day: 'numeric', month: 'short' },
	shortWithYear: { day: 'numeric', month: 'short', year: 'numeric' },
	time: { hour: '2-digit', hourCycle: 'h23', minute: '2-digit' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>

const format = (kind: keyof typeof formats, time: number | string, timeZone: string, locale: string) => {
	const date = new Date(time)
	if (Number.isNaN(date.getTime())) return ''
	return dateFormat(locale, { ...formats[kind], timeZone }).format(date)
}

/** The hour of a message, such as `14:05`. Empty if it is not a time. */
export const chatTime = (time: number | string, timeZone: string, locale: string = DEFAULT_LOCALE) => format('time', time, timeZone, locale)

/** Which day it is there, as `2026-12-28`. */
export const chatDayKey = (time: number | string, timeZone: string) => format('day', time, timeZone, 'en-CA')

/** Today, yesterday or the date, with its year when it is not this one. A short one is for a list, where it is not a title. */
export const chatDayName = (time: number | string, now: number, timeZone: string, { locale, messages: { message } }: UITexts, isShort = false) => {
	const day = chatDayKey(time, timeZone)
	const today = chatDayKey(now, timeZone)
	if (day === today) return message.today
	// From the date and not from the hour: a day with a change of time is not 24 hours long.
	if (day === new Date(Date.parse(today) - DAY).toISOString().slice(0, 10)) return message.yesterday
	const isThisYear = day.slice(0, 4) === today.slice(0, 4)
	const name = format(isShort ? (isThisYear ? 'short' : 'shortWithYear') : isThisYear ? 'long' : 'longWithYear', time, timeZone, locale)
	return name.charAt(0).toUpperCase() + name.slice(1)
}

/** A row of a conversation, with what it needs to be painted among the others. */
export interface ChatRow<T> {
	/** It follows one of the same author: their name and their picture are already there. */
	continued: boolean
	/** The name of the day that begins with it. */
	day: string | undefined
	row: T
}

export const groupChatRows = <T>(rows: readonly T[], { authorOf, now, texts, timeOf, timeZone }: { authorOf?: ((row: T) => string | undefined) | undefined; now: number; texts: UITexts; timeOf?: ((row: T) => number | string | undefined) | undefined; timeZone: string }): ChatRow<T>[] => {
	let lastDay = ''
	let lastAuthor: string | undefined
	let lastTime: number | undefined
	return rows.map((row) => {
		const written = timeOf?.(row)
		const time = written === undefined ? undefined : new Date(written).getTime()
		// Without a time, such as one that is still being written, it is of the same day as the one before.
		const key = written === undefined ? '' : chatDayKey(written, timeZone)
		const day = key && key !== lastDay ? chatDayName(written!, now, timeZone, texts) : undefined
		if (key) lastDay = key
		const author = authorOf?.(row)
		const isSoon = time === undefined || lastTime === undefined || time - lastTime <= GROUP_WITHIN
		const continued = author !== undefined && author === lastAuthor && day === undefined && isSoon
		lastAuthor = author
		lastTime = time
		return { continued, day, row }
	})
}

/** Each emoji once, in the order they came, with those who chose it. */
export const groupReactions = (reactions: readonly UIMessageReaction[]) => [...new Set(reactions.map(({ emoji }) => emoji))].map((emoji) => ({ authors: reactions.filter((reaction) => reaction.emoji === emoji).map(({ author }) => author), emoji }))

/**
 * How many rows came after the last one of those that were seen. Those that come before, as older ones do, are not news.
 * `undefined` when none of the seen ones is left: it is another conversation.
 */
export const countChatArrivals = (seen: readonly string[], keys: readonly string[]) => {
	if (seen.length === 0) return keys.length
	const known = new Set(seen)
	for (let place = keys.length - 1; place >= 0; place--) if (known.has(keys[place]!)) return keys.length - 1 - place
	return undefined
}

/** The first of some rows, one under another, that reaches below `top`. `count` if none does. */
export const firstChatRowBelow = (count: number, bottomOf: (place: number) => number, top: number) => {
	let low = 0
	let high = count
	while (low < high) {
		const middle = (low + high) >> 1
		if (bottomOf(middle) > top) high = middle
		else low = middle + 1
	}
	return low
}

/**
 * Whether a key sends what is written. With a finger there is a button for it, and Enter is the only way to a new line.
 * `keyCode` 229 is how Safari says that the Enter only accepted a text that was being composed.
 */
export const isChatSendKey = ({ isComposing, key, keyCode, shiftKey }: { isComposing?: boolean; key: string; keyCode?: number; shiftKey: boolean }, isTouch: boolean) => key === 'Enter' && !shiftKey && !isTouch && !isComposing && keyCode !== 229
