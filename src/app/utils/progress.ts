import { DEFAULT_LOCALE, numberFormat } from './intl'

/** A bar that can be painted: a `max` that is not one is 100, and the value stays inside. Without a number, it is not known. */
export const readProgress = (value: number | undefined, max: number) => {
	const limit = Number.isFinite(max) && max > 0 ? max : 100
	return { max: limit, value: value === undefined || Number.isNaN(value) ? undefined : Math.min(Math.max(value, 0), limit) }
}

/** Whole, and rounded down: it does not say 100 % before it is done. The extra bit is for 57 / 100 * 100, which is 56.99…. */
export const formatPercent = (value: number, max: number, locale: string = DEFAULT_LOCALE) => numberFormat(locale, { style: 'percent' }).format(Math.floor((value / max) * 100 + 1e-9) / 100)
