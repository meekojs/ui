import type { UITexts } from '../types/messages'
import type { UIFile } from '../types/ui'

import { DEFAULT_LOCALE, listFormat, numberFormat } from './intl'

/** What can be asked of the files that are chosen. */
export interface FileRules {
	/** As that of `<input type="file">`: types and extensions. */
	accept?: string | undefined
	max?: number | undefined
	/** In bytes, of each one. */
	maxSize?: number | undefined
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

/** By thousands, as the systems of a phone and of a Mac show it. */
export const formatBytes = (bytes: number, locale: string = DEFAULT_LOCALE) => {
	let size = bytes
	let unit = 0
	// Rounded, or 999 960 bytes would be "1000 KB".
	while (Math.round(size * 10) / 10 >= 1000 && unit < UNITS.length - 1) {
		size /= 1000
		unit++
	}
	return `${numberFormat(locale, { maximumFractionDigits: 1 }).format(size)} ${UNITS[unit]}`
}

const NAME_END = 10

/** In two parts: only the first one is cut where it does not fit, since the end tells one file from another, and its type. */
export const splitFileName = (name: string): [start: string, end: string] => {
	// An accent of a Mac is a letter of its own until it is joined, and an emoji is two.
	const letters = [...name.normalize('NFC')]
	return [letters.slice(0, -NAME_END).join(''), letters.slice(-NAME_END).join('')]
}

const EXTENSION = /[^.]\.([a-z\d]{1,4})$/i

/** Its type as it is written in its name, such as `PDF`, if it is short enough to be told by it. */
export const fileExtension = (name: string) => EXTENSION.exec(name)?.[1]?.toUpperCase()

/** What tells a file from the others: the same one, chosen again, is another object. */
export const fileKey = ({ lastModified, name, size, url }: UIFile & { lastModified?: number }) => url ?? [name, size, lastModified].join('/')

/** Each one with a key of its own, also when two are the same. */
export const withKeys = <T extends UIFile>(files: readonly T[]) => {
	const times = new Map<string, number>()
	return files.map((file) => {
		const key = fileKey(file)
		const time = times.get(key) ?? 0
		times.set(key, time + 1)
		return { file, key: `${key}#${time}` }
	})
}

/** The browser only filters what is chosen, and not what is dropped. */
export const matchesAccept = ({ name, type }: Pick<File, 'name' | 'type'>, accept = '') => {
	const tokens = accept
		.toLowerCase()
		.split(',')
		.map((token) => token.trim())
		.filter(Boolean)
	if (tokens.length === 0) return true
	return tokens.some((token) => {
		if (token === '*/*') return true
		if (token.startsWith('.')) return name.toLowerCase().endsWith(token)
		return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token
	})
}

/** Adds what is chosen to what there was, and says what was left out and why. What was already there is not repeated. */
export const addFiles = <T extends UIFile, F extends File>(current: readonly T[], chosen: readonly F[], { accept, max = Infinity, maxSize = Infinity }: FileRules, { fill, locale, messages: { fileRules }, plural }: UITexts) => {
	const files: (F | T)[] = [...current]
	const known = new Set(files.map(fileKey))
	const rejected: F[] = []
	const reasons = new Set<string>()
	for (const file of chosen) {
		if (known.has(fileKey(file))) continue
		const reason = !matchesAccept(file, accept) ? fileRules.type : file.size > maxSize ? fill(fileRules.size, { size: formatBytes(maxSize, locale) }) : files.length >= max ? plural(fileRules.max, max) : undefined
		if (reason) {
			rejected.push(file)
			reasons.add(reason)
			continue
		}
		known.add(fileKey(file))
		files.push(file)
	}
	const [first] = rejected
	if (!first) return { files, message: undefined, rejected }
	const subject = plural(fileRules.rejected, rejected.length, { name: first.name })
	return { files, message: `${subject}: ${listFormat(locale, { type: 'conjunction' }).format(reasons)}.`, rejected }
}
