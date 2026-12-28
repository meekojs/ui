import type { UITableDirection, UITableValue } from '../types/ui'

import { collator, DEFAULT_LOCALE } from './intl'

/** The digits count as a number: «Versión 2» goes before «Versión 10». */
const ORDER = { numeric: true, sensitivity: 'base' } as const

const isEmpty = (value: UITableValue) => value === null || value === undefined || value === '' || Number.isNaN(value) || (value instanceof Date && Number.isNaN(value.getTime()))

/** In a new list, by what `valueOf` gives of each one. What has no value goes last, also from the largest to the smallest. */
export const sortRows = <T>(rows: readonly T[], valueOf: (row: T) => UITableValue, direction: UITableDirection, locale: string = DEFAULT_LOCALE): T[] =>
	rows
		.map((row) => ({ row, value: valueOf(row) }))
		.sort((first, second) => {
			const byEmpty = Number(isEmpty(first.value)) - Number(isEmpty(second.value))
			if (byEmpty || isEmpty(first.value)) return byEmpty
			const areTexts = typeof first.value === 'string' || typeof second.value === 'string'
			const order = areTexts ? collator(locale, ORDER).compare(String(first.value), String(second.value)) : Number(first.value) - Number(second.value)
			return direction === 'asc' ? order : -order
		})
		.map(({ row }) => row)
