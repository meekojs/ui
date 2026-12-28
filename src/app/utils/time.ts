/** An hour is always `09:30`, whatever is written. */
export const isTime = (text: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text)

const WRITTEN = /^(\d{1,2})(?:\s*[:.h]\s*(\d{2})(?::\d{2})?|(\d{2}))?\s*h?\s*(?:([ap])\.?\s?m\.?)?$/i

/** `930`, `9.30`, `9h30` or `9:30 pm`. What is not an hour stays as it was written, for a schema to refuse it. */
export const parseTime = (text: string) => {
	const written = text.trim()
	const [, hour, minutes, joined = '00', half] = WRITTEN.exec(written) ?? []
	if (hour === undefined) return written
	const isMorning = half?.toLowerCase() === 'a'
	const hours = half ? (Number(hour) % 12) + (isMorning ? 0 : 12) : Number(hour)
	const time = `${String(hours).padStart(2, '0')}:${minutes ?? joined}`
	return isTime(time) ? time : written
}

/** It puts the colon by itself: the numeric keyboard of a phone does not have it. */
export const maskTime = (text: string) => text.replace(/^([01]\d|2[0-3]|[3-9])(\d{2})$/, '$1:$2')

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

const toTime = (minutes: number) => [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':')

/** The hours of a list, one each `step` minutes. */
export const listTimes = (step = 30, min = '00:00', max = '23:59') => {
	const first = toMinutes(min)
	const count = Math.floor((toMinutes(max) - first) / step) + 1
	return Array.from({ length: Math.max(count, 0) }, (_, place) => toTime(first + place * step))
}
