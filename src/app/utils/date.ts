import { dateFormat, DEFAULT_LOCALE } from './intl'
import { isTime, maskTime, parseTime } from './time'

/** A day is always a text, `2026-12-27`: a `Date` is a moment, and in another time zone it can be the day before. */
export type DateMode = 'date' | 'datetime' | 'month' | 'range'

const RANGE_SEPARATOR = ' – '

const toDate = (day: string) => new Date(`${day}T00:00:00Z`)

const toDay = (date: Date) => date.toISOString().slice(0, 10)

/** Of the years of four digits. */
export const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toDate(text).getTime()) && toDay(toDate(text)) === text

/** A month without its day: `2026-12`. */
export const isMonth = (text: string) => /^\d{4}-\d{2}$/.test(text) && isDay(`${text}-01`)

const joinDay = (year: number, month: number, day: number) => [String(year).padStart(4, '0'), ...[month, day].map((part) => String(part).padStart(2, '0'))].join('-')

/** The one of the clock of whoever asks. */
export const getToday = () => {
	const now = new Date()
	return joinDay(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export const addDays = (day: string, count: number) => {
	const date = toDate(day)
	date.setUTCDate(date.getUTCDate() + count)
	return toDay(date)
}

/** The same day of another month, or its last one: a month after January 31 is February 28. */
export const addMonths = (day: string, count: number) => {
	const date = toDate(`${day.slice(0, 7)}-01`)
	date.setUTCMonth(date.getUTCMonth() + count + 1, 0)
	return joinDay(date.getUTCFullYear(), date.getUTCMonth() + 1, Math.min(Number(day.slice(8)), date.getUTCDate()))
}

export const startOfMonth = (day: string) => `${day.slice(0, 7)}-01`

export const endOfMonth = (day: string) => addDays(addMonths(startOfMonth(day), 1), -1)

/** Where the week starts on Sunday. Written here and not asked to `Intl`: not every browser knows it, and it would not agree with the server. */
const SUNDAY_FIRST = new Set('AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' '))

const startsOnSunday = (locale: string) => SUNDAY_FIRST.has(new Intl.Locale(locale).maximize().region ?? '')

/** What is left between two limits, of a day or of a month: both are texts that sort as the calendar does. */
export const keepBetween = (value: string, min?: string, max?: string) => (min !== undefined && value < min ? min : max !== undefined && value > max ? max : value)

/** The first day of its week: Monday, or Sunday in the languages of where it is so. */
export const startOfWeek = (day: string, locale: string = DEFAULT_LOCALE) => addDays(day, -((toDate(day).getUTCDay() + (startsOnSunday(locale) ? 0 : 6)) % 7))

/** The seven days from one, such as that of `startOfWeek`. */
export const listDays = (first: string) => Array.from({ length: 7 }, (_, place) => addDays(first, place))

/** The six weeks that cover its month, always six, so the calendar never changes its height. */
export const listWeeks = (day: string, locale?: string) => {
	const first = startOfWeek(startOfMonth(day), locale)
	return Array.from({ length: 6 }, (_, week) => listDays(addDays(first, week * 7)))
}

const formats = {
	day: { dateStyle: 'full', timeZone: 'UTC' },
	month: { month: 'long', timeZone: 'UTC', year: 'numeric' },
	monthName: { month: 'long', timeZone: 'UTC' },
	shortMonth: { month: 'short', timeZone: 'UTC', year: 'numeric' },
	weekday: { timeZone: 'UTC', weekday: 'long' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>

/** `domingo, 27 de diciembre de 2026`, `diciembre de 2026`, `diciembre` or `domingo`. */
export const describeDay = (day: string, part: keyof typeof formats = 'day', locale: string = DEFAULT_LOCALE) => dateFormat(locale, formats[part]).format(toDate(day))

/** The two letters over a column of days: `lu`. */
export const weekdayLetters = (day: string, locale?: string) => describeDay(day, 'weekday', locale).slice(0, 2)

/** The month of a week, `enero de 2027`, or the two that it goes through: `dic 2026 – ene 2027`. Joined here and not with `formatRange`: its spaces are not the same in the server as in every browser. */
export const describeWeek = (first: string, last: string, locale?: string) => (first.slice(0, 7) === last.slice(0, 7) ? describeDay(first, 'month', locale) : [first, last].map((day) => describeDay(day, 'shortMonth', locale)).join(RANGE_SEPARATOR))

/** The days that a value has: one, or both ends of a range. */
export const daysOf = (value: string) => value.split(/[T/]/).filter(isDay)

/** What is left of a range between two limits. It is empty when all of it is out. */
export const clipRange = (range: string, min?: string, max?: string) => {
	const [first = '', last = ''] = daysOf(range)
	const start = min !== undefined && first < min ? min : first
	const end = max !== undefined && last > max ? max : last
	return start <= end ? `${start}/${end}` : ''
}

/** Whether it is a value, and not something that was written and nobody understood. */
export const isDateValue = (value: string, mode: DateMode) => {
	if (mode === 'date') return isDay(value)
	if (mode === 'month') return isMonth(value)
	const [start = '', end = '', ...others] = value.split(mode === 'range' ? '/' : 'T')
	return others.length === 0 && isDay(start) && (mode === 'range' ? isDay(end) && start <= end : isTime(end))
}

export type DatePart = 'day' | 'month' | 'year'

/** How a language writes a date with numbers: in which order, and with what between them. `27/12/2026`, `12/27/2026` or `27.12.2026`. */
export const dateOrderOf = (locale: string = DEFAULT_LOCALE) => {
	const parts = dateFormat(locale, { calendar: 'gregory', day: '2-digit', month: '2-digit', timeZone: 'UTC', year: 'numeric' }).formatToParts(0)
	const order = parts.map(({ type }) => type).filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year')
	return {
		order,
		separator:
			parts
				.find(({ type }) => type === 'literal')
				?.value.trim()
				.charAt(0) || '/',
	}
}

const formatDay = (value: string, locale: string) => {
	const [year = '', month = '', day = ''] = value.split('-')
	const { order, separator } = dateOrderOf(locale)
	return order.map((part) => ({ day, month, year })[part]).join(separator)
}

/** In a month there is no day. */
const monthOrderOf = (locale: string) => {
	const { order, separator } = dateOrderOf(locale)
	return { isYearFirst: order.indexOf('year') < order.indexOf('month'), separator }
}

/** As a language writes it: in Spanish `27/12/2026`, `12/2026`, `27/12/2026 09:30` or `01/12/2026 – 27/12/2026`. */
export const formatDate = (value: string, mode: DateMode = 'date', locale: string = DEFAULT_LOCALE) => {
	if (!isDateValue(value, mode)) return value
	if (mode === 'month') {
		const [year = '', month = ''] = value.split('-')
		const { isYearFirst, separator } = monthOrderOf(locale)
		return (isYearFirst ? [year, month] : [month, year]).join(separator)
	}
	if (mode === 'range')
		return value
			.split('/')
			.map((day) => formatDay(day, locale))
			.join(RANGE_SEPARATOR)
	const [day = '', time] = value.split('T')
	return [formatDay(day, locale), time].filter(Boolean).join(' ')
}

/** Two digits are of this century up to 20 years from now, and the others of the last one. */
const readYear = (year: string | undefined, current: number) => {
	if (year === undefined) return current
	if (year.length === 4) return Number(year)
	const century = current - (current % 100)
	return Number(year) + century - (Number(year) > (current % 100) + 20 ? 100 : 0)
}

/** Its numbers, each one by what it is: `27/12/2026`, `271226` or `27/12`, without the year. `undefined` if it is not a date. */
const readDay = (text: string, locale: string): undefined | { day: string; month: string; year?: string } => {
	const written = text.trim()
	const { order } = dateOrderOf(locale)
	const isJoined = /^(?:\d{6}|\d{8})$/.test(written)
	const wide = written.length === 8 ? '(\\d{4})' : '(\\d{2})'
	const numbers = isJoined ? new RegExp(order.map((part) => (part === 'year' ? wide : '(\\d{2})')).join('')).exec(written)!.slice(1) : /^\d+(?:[\s./-]\d+){1,2}$/.test(written) ? written.split(/[\s./-]/) : []
	const found = numbers.length === 2 ? order.filter((part) => part !== 'year') : order
	const { day = '', month = '', year } = Object.fromEntries(numbers.map((number, place) => [found[place], number])) as Partial<Record<DatePart, string>>
	if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month)) return
	if (year === undefined) return { day, month }
	return /^(?:\d{2}|\d{4})$/.test(year) ? { day, month, year } : undefined
}

const parseDay = (text: string, today: string, locale: string) => {
	const parts = readDay(text, locale)
	if (!parts) return text.trim()
	const day = joinDay(readYear(parts.year, Number(today.slice(0, 4))), Number(parts.month), Number(parts.day))
	return isDay(day) ? day : text.trim()
}

/** `12/2026`, `122026`, `12-26` or `12`, which is of this year. A year of four digits is told by them, wherever it is. */
const parseMonth = (text: string, today: string, locale: string) => {
	const { isYearFirst } = monthOrderOf(locale)
	const joined = isYearFirst ? /^(\d{4})(\d{2})$/ : /^(\d{2})(\d{4})$/
	const [first = '', second = ''] = (joined.exec(text) ?? /^(\d{1,4})[\s./-]+(\d{1,4})$/.exec(text) ?? []).slice(1)
	const [year, month] = first === '' ? [undefined, text] : first.length === 4 || (isYearFirst && second.length < 4) ? [first, second] : [second, first]
	if (!/^\d{1,2}$/.test(month) || !/^(?:\d{2}|\d{4})?$/.test(year ?? '')) return text
	const value = joinDay(readYear(year, Number(today.slice(0, 4))), Number(month), 1).slice(0, 7)
	return isMonth(value) ? value : text
}

const hasYear = (text: string, locale: string) => readDay(text, locale)?.year !== undefined

/** One end can take the year of the other, and a range can go from one year to the next: `27/12 – 05/01`. */
const parseRange = (first: string, second: string, today: string, locale: string) => {
	if (hasYear(second, locale) && !hasYear(first, locale)) {
		const end = parseDay(second, today, locale)
		const start = parseDay(first, end, locale)
		return [start > end ? parseDay(first, addMonths(end, -12), locale) : start, end]
	}
	const start = parseDay(first, today, locale)
	if (!isDay(start)) return [start, second]
	const end = parseDay(second, start, locale)
	return [start, end < start && !hasYear(second, locale) ? parseDay(second, addMonths(start, 12), locale) : end]
}

/** Both ends of a range, or a day and its hour. */
const splitDate = (written: string, mode: DateMode) => {
	const [, first = '', second = ''] = (mode === 'range' ? /^(.+?)\s*(?:–|\s(?:-|al?|to)\s)\s*(.+)$/ : /^(\d+\s\d+\s\d+|\S+)[\sT]+(.+)$/).exec(written) ?? []
	return [first, second] as const
}

/** It is a date, and nobody wrote its year: it took that of today. */
export const isYearGuessed = (text: string, mode: DateMode = 'date', locale: string = DEFAULT_LOCALE) => {
	const written = text.trim()
	if (mode === 'month') return /^\d{1,2}$/.test(written) && isMonth(parseMonth(written, getToday(), locale))
	const [first, second] = splitDate(written, mode)
	const days = { date: [written], datetime: [first], range: [first, second] }[mode]
	return isDateValue(parseDate(written, mode, undefined, locale), mode) && !isDateValue(written, mode) && !days.some((day) => isDay(day) || hasYear(day, locale))
}

/**
 * The value of what was written: `27/12/2026`, `27-12-26` or `27/12`, which is of this year. What is not a date stays as it
 * was written, for a schema to refuse it: empty, it would be lost without a word. The server needs it too, for a form
 * without JavaScript.
 */
export const parseDate = (text: string, mode: DateMode = 'date', today = getToday(), locale: string = DEFAULT_LOCALE) => {
	const written = text.trim()
	if (mode === 'month') return parseMonth(written, today, locale)
	if (mode === 'date' || isDateValue(written, mode)) return parseDay(written, today, locale)
	const [first, second] = splitDate(written, mode)
	const value = mode === 'range' ? parseRange(first, second, today, locale).sort().join('/') : `${parseDay(first, today, locale)}T${parseTime(second)}`
	return isDateValue(value, mode) ? value : written
}

const maskDay = (text: string, locale: string) => {
	const { order, separator } = dateOrderOf(locale)
	const [first = 2, second = 2] = order.map((part) => (part === 'year' ? 4 : 2))
	if (!new RegExp(`^[\\d\\${separator}]*$`).test(text)) return text
	return text.replace(new RegExp(`^(\\d{${first}})(\\d)`), `$1${separator}$2`).replace(new RegExp(`^(\\d{1,${first}}\\${separator}\\d{${second}})(\\d)`), `$1${separator}$2`)
}

/** It puts by itself what goes between the numbers: the numeric keyboard of a phone does not have it. */
export const maskDate = (text: string, mode: DateMode = 'date', locale: string = DEFAULT_LOCALE) => {
	if (mode === 'month') {
		const { isYearFirst, separator } = monthOrderOf(locale)
		return text.replace(isYearFirst ? /^(\d{4})(\d+)$/ : /^(\d{2})(\d+)$/, `$1${separator}$2`)
	}
	const { order, separator } = dateOrderOf(locale)
	// The last number needs all its digits, or what comes after it could be its own.
	const whole = order.map((part, place) => (part === 'year' ? '\\d{4}' : place === 2 ? '\\d{2}' : '\\d{1,2}')).join(`\\${separator}`)
	const masked = maskDay(text, locale)
	const [, day, rest] = new RegExp(`^(${whole})\\D*(\\d.*)$`).exec(masked) ?? []
	if (mode === 'date' || !day || !rest) return masked
	return mode === 'range' ? day + RANGE_SEPARATOR + maskDay(rest, locale) : `${day} ${maskTime(rest)}`
}
