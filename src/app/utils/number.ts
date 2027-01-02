import { DEFAULT_LOCALE, numberFormat } from './intl'

export interface NumberRules {
	max?: number | undefined
	min?: number | undefined
	step?: number | undefined
}

/** More than anybody writes, and less than those that a sum leaves by mistake: 0.1 + 0.2. */
export const MOST_DECIMALS = 10

export const decimalsOf = (value: number) => (String(value).split('.')[1] ?? '').length

const round = (value: number, decimals: number) => Number(value.toFixed(decimals))

export const clampNumber = (value: number, { max = Infinity, min = -Infinity }: NumberRules) => Math.min(Math.max(value, min), max)

/** What a language puts between the thousands when somebody writes them: a point where the decimals go after a comma. */
export const thousandsMarkOf = (locale: string = DEFAULT_LOCALE) =>
	numberFormat(locale, {})
		.formatToParts(0.5)
		.some(({ type, value }) => type === 'decimal' && value === ',')
		? '.'
		: ','

/** In Spanish `1.500` is a thousand and a half, but `1.5` and `0.125` are what a keypad without a comma writes. */
const isGrouped = (text: string, separator: string, locale: string) => separator === thousandsMarkOf(locale) && /^[1-9]\d{0,2}[.,]\d{3}$/.test(text)

/** `1.234.567`. In India the groups in the middle have two digits. */
const GROUPS = /^[1-9]\d{0,2}([.,])(?:\d{2,3}\1)*\d{3}$/

/** Whatever is around it, and the number. */
const WRITTEN = /^(\D*?)([.,]?\d[\d\s.,]*)\D*$/

/**
 * What somebody wrote or pasted: `1.234,5 €` is 1234.5, and `1,234.5` too. It is `null` without a number, or with more
 * than one: `5-3`, or `0,009,99`, which is an amount written after the zeros that were there.
 */
export const parseNumber = (text: string, decimals = MOST_DECIMALS, locale: string = DEFAULT_LOCALE) => {
	const [, before = '', written] = WRITTEN.exec(text) ?? []
	if (written === undefined) return null
	const digits = written.replaceAll(/\s/g, '')
	const last = Math.max(digits.lastIndexOf(','), digits.lastIndexOf('.'))
	const isRepeated = last !== -1 && digits.indexOf(digits.charAt(last)) !== last
	if (isRepeated && !GROUPS.test(digits)) return null
	const isWhole = last === -1 || isRepeated || isGrouped(digits, digits.charAt(last), locale)
	const [whole, decimal] = isWhole ? [digits, ''] : [digits.slice(0, last), digits.slice(last + 1)]
	const value = round(Number(`${whole.replaceAll(/\D/g, '')}.${decimal}`), decimals)
	return /[-−]/.test(before) && value !== 0 ? -value : value
}

/** Always with the same decimals, or only with those it has when `least` is 0. */
export const formatNumber = (value: null | number, decimals = 0, least = decimals, locale: string = DEFAULT_LOCALE) => (value === null ? '' : numberFormat(locale, { maximumFractionDigits: decimals, minimumFractionDigits: least }).format(value))

/**
 * To the next step, or several, as the arrows of the browser do: from 7, with a step of 5, it is 10. Without a value it
 * starts at `stepFrom`, whichever way it goes, or else at the first one.
 */
export const stepNumber = (value: null | number, steps: number, { max, min, step = 1, stepFrom }: NumberRules & { stepFrom?: number | undefined }) => {
	if (value === null) return stepFrom === undefined ? (min ?? clampNumber(steps * step, { max })) : clampNumber(stepFrom, { max, min })
	const start = min ?? 0
	// Rounded, or 0.3 / 0.1 would not be 3.
	const place = round((value - start) / step, 6)
	const next = (steps > 0 ? Math.floor(place) : Math.ceil(place)) + steps
	return clampNumber(round(start + next * step, Math.max(decimalsOf(step), decimalsOf(start))), { max, min })
}
