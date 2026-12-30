import { parseNumber } from '@meekojs/ui/runtime'
import { parsePhone } from '@meekojs/ui/runtime'

/** What is wrong with the value of a field, or `false`. */
type LabCheck<Value> = (value: Value) => false | string

/** Reads what was given to a field: its value, and what is wrong with it. */
type LabField<Value> = (given: unknown) => { issues?: LabIssue[]; message: false | string; value?: Value }

/** What is wrong in a part of it, such as `['lines', 0, 'amount']`. */
interface LabIssue {
	message: string
	path: (number | string)[]
}

const wrongType = { message: 'El valor no es válido.' }

/** Nothing written is an empty text. */
export const labText =
	(check: LabCheck<string>): LabField<string> =>
	(given = '') =>
		typeof given === 'string' ? { message: check(given), value: given } : wrongType

/** A text that can be nothing at all, as `null` in a database. Without JavaScript, nothing is an empty text. */
export const labNullable =
	(check: LabCheck<string> = () => false): LabField<null | string> =>
	(given = null) =>
		given === null || typeof given === 'string' ? { message: given ? check(given) : false, value: given || null } : wrongType

/** Without JavaScript it comes as it was written. */
export const labNumber =
	(check: LabCheck<null | number>): LabField<null | number> =>
	(given = null) => {
		const value = typeof given === 'string' ? parseNumber(given) : given
		return value === null || typeof value === 'number' ? { message: check(value), value } : wrongType
	}

/** The same, where there always is one, such as in a slider. */
export const labAmount =
	(check: LabCheck<number> = () => false): LabField<number> =>
	(given) => {
		const { value } = labNumber(() => false)(given)
		return typeof value === 'number' ? { message: check(value), value } : wrongType
	}

/** From one to another, such as those of a slider. Without JavaScript, the name of their control ends in `[]`. */
export const labRange =
	(check: LabCheck<readonly [from: number, to: number]> = () => false): LabField<readonly [from: number, to: number]> =>
	(given) => {
		const [from, to, ...others] = (Array.isArray(given) ? given : []).map((end: unknown) => (typeof end === 'string' ? parseNumber(end) : end))
		if (typeof from !== 'number' || typeof to !== 'number' || others.length > 0) return wrongType
		if (from > to) return wrongType
		return { message: check([from, to]), value: [from, to] }
	}

/** The same: with its spaces, and with `+` or `00` before its country. */
export const labPhone =
	(check: LabCheck<string>): LabField<string> =>
	(given = '') => {
		if (typeof given !== 'string') return wrongType
		const value = parsePhone(given)
		return { message: check(value), value }
	}

/** Several texts, such as those of a select. Without JavaScript they only come as a list if the name of their control ends in `[]`. */
export const labList =
	(check: LabCheck<readonly string[]> = () => false): LabField<readonly string[]> =>
	(given = []) =>
		Array.isArray(given) && given.every((item) => typeof item === 'string') ? { message: check(given), value: given } : wrongType

/** Several numbers, such as the ids of a select. Without JavaScript they come as they were written. */
export const labNumbers =
	(check: LabCheck<readonly number[]> = () => false): LabField<readonly number[]> =>
	(given = []) => {
		const value = (Array.isArray(given) ? given : [undefined]).map((item: unknown) => (typeof item === 'string' ? parseNumber(item) : item))
		return value.every((item) => typeof item === 'number') ? { message: check(value), value } : wrongType
	}

/** New ones and, with `isSaved`, which says how they are, some that are already in the server. */
export const labFiles =
	<Saved = never>(check: LabCheck<readonly (File | Saved)[]>, isSaved: (item: unknown) => item is Saved = (_item): _item is Saved => false): LabField<readonly (File | Saved)[]> =>
	(given = []) =>
		Array.isArray(given) && given.every((file) => file instanceof File || isSaved(file)) ? { message: check(given), value: given } : wrongType

/** A form without JavaScript sends "on", or nothing at all: the server turns that text into `true` after it is rejected here. */
export const labFlag =
	(check: LabCheck<boolean> = () => false): LabField<boolean> =>
	(given = false) =>
		typeof given === 'boolean' ? { message: check(given), value: given } : wrongType

/**
 * A schema, from the fields of a form. It is so the lab does not need a library. The server uses it too, so it trusts
 * nothing: it checks the type of each value, and leaves out what it does not know.
 */
export const labSchema = <Values extends object>(fields: { [Key in keyof Values]: LabField<Values[Key]> }) => ({
	'~standard': {
		types: undefined as undefined | { input: Values; output: Values },
		validate: (input: unknown) => {
			const given = new Map<string, unknown>(Object.entries(input ?? {}))
			const results = Object.entries<LabField<unknown>>(fields).map(([key, read]) => ({ ...read(given.get(key)), key }))
			const issues = results.flatMap(({ issues: inside = [], key, message }): LabIssue[] => [
				...(message ? [{ message, path: [key] }] : []),
				...inside.map((issue) => ({ ...issue, path: [key, ...issue.path] })),
			])
			if (issues.length > 0) return { issues }
			return { value: Object.fromEntries(results.map(({ key, value }) => [key, value])) as Values }
		},
		vendor: 'lab',
		version: 1 as const,
	},
})

/** Several with the same fields, such as the lines of an order. What is wrong in one goes to its own field. */
export const labRows =
	<Row extends object>(fields: { [Key in keyof Row]: LabField<Row[Key]> }, check: LabCheck<readonly Row[]> = () => false): LabField<readonly Row[]> =>
	(given = []) => {
		if (!Array.isArray(given)) return wrongType
		const rows = given.map((row: unknown) => labSchema(fields)['~standard'].validate(row))
		const issues = rows.flatMap((row, place) => (row.issues ?? []).map((issue) => ({ ...issue, path: [place, ...issue.path] })))
		if (issues.length > 0) return { issues, message: false }
		const value = rows.flatMap((row) => (row.value ? [row.value] : []))
		return { message: check(value), value }
	}
