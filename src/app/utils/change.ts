import { DEFAULT_LOCALE, numberFormat } from './intl'

export interface Change {
	direction: 'down' | 'same' | 'up'
	/** How much, without a sign: the direction already says it. */
	text: string
}

/** How much a number changed since the previous one. From nothing, or from what is not known, there is no percentage to give. */
export const readChange = (value: number, previous: null | number, locale: string = DEFAULT_LOCALE): Change | undefined => {
	if (previous === null || !Number.isFinite(value) || !Number.isFinite(previous)) return
	if (previous === 0 && value !== 0) return
	const ratio = value === previous ? 0 : (value - previous) / Math.abs(previous)
	// What would be read as 0 % did not change for who reads it.
	const isSame = Math.abs(ratio) < 0.0005
	return { direction: isSame ? 'same' : ratio > 0 ? 'up' : 'down', text: numberFormat(locale, { maximumFractionDigits: 1, style: 'percent' }).format(isSame ? 0 : Math.abs(ratio)) }
}
