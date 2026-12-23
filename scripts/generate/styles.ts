import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { root } from './sources.ts'

/*
 * What an application can style of a component, read from its template and its sheet: the class of each part that `ui`
 * takes classes for, and the variables that its sheet reads, `--ui-<component>-…`.
 */

export interface StyledPart {
	readonly name: string
	/** Its class. Without one, the component gives the classes to a component inside it. */
	readonly class?: string
}

export interface StyleVariable {
	readonly name: string
	/** What it is worth unless someone sets it; without it, it depends on another prop. */
	readonly default?: string
}

export interface ComponentStyles {
	readonly parts: readonly StyledPart[]
	readonly variables: readonly StyleVariable[]
}

/** The word of a component in its classes: `UIBarList` is `bar-list`. */
const kebab = (name: string): string =>
	name
		.replace(/^UI/, '')
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()

/** The text without its comments, in the folder of a component and those inside it. */
function readFolder(folder: string, extension: string): string {
	return (readdirSync(folder, { recursive: true }) as string[])
		.filter((file) => file.endsWith(extension))
		.map((file) => readFileSync(`${folder}/${file}`, 'utf8'))
		.join('\n')
		.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** The templates of a component: those of its folder and the internal ones that they import. */
function readTemplates(folder: string): string {
	const own = readFolder(folder, '.meeko')
	const shared = new Set([...own.matchAll(/from '(?:\.\.\/)+internal\/(\w+)\.meeko'/g)].map(([, name]) => `${root}/src/app/components/internal/${name}.meeko`))
	return [own, ...[...shared].filter((path) => existsSync(path)).map((path) => readFileSync(path, 'utf8'))].join('\n')
}

/** The list that a position is in, from its bracket: `['ui-card__title', `. */
function listBefore(source: string, end: number): string {
	let depth = 0
	for (let index = end - 1; index >= 0; index--) {
		if (source[index] === ']') depth++
		else if (source[index] === '[' && depth-- === 0) return source.slice(index, end)
	}
	return ''
}

/**
 * The class in the list that also takes the classes of a part, `['ui-card__title', theme.ui.title]`: the one of the
 * component or, if the part is a piece that several share, the one of the piece (`ui-chevron`). A part that reaches its
 * element in another way is found by its name: `ui-notice__title`.
 */
function partClass(source: string, word: string, part: string): string | undefined {
	if (part === 'base') return new RegExp(`\\bui-${word}(?![\\w-])`).exec(source)?.[0]
	for (const { index } of source.matchAll(new RegExp(`\\btheme\\.ui\\.${part}\\b`, 'g'))) {
		const names = [...listBefore(source, index).matchAll(/\bui-[\w-]+(?![\w-]|\$)/g)].map(([name]) => name).filter((name) => !name.endsWith('-'))
		const name = names.find((candidate) => candidate.startsWith(`ui-${word}__`)) ?? names.find((candidate) => candidate.includes('__')) ?? names[0]
		if (name) return name
	}
	const named = [...source.matchAll(new RegExp(`\\bui-[a-z0-9-]+__${kebab(part)}(?![\\w-])`, 'g'))].map(([name]) => name)
	return named.find((name) => name.startsWith(`ui-${word}__`)) ?? named[0]
}

/** The value of each token of the page, the first one it is given. */
function readTokens(): Map<string, string> {
	const tokens = new Map<string, string>()
	for (const [, name, value] of readFileSync(`${root}/src/app/styles/tokens.css`, 'utf8').matchAll(/^\s*(--ui-[\w-]+):\s*([^;]+);/gm)) if (!tokens.has(name!)) tokens.set(name!, value!.replace(/\s+/g, ' '))
	return tokens
}

/** The fallback of a `var()` from the end of its name, up to the parenthesis that closes it. */
function fallback(text: string, start: number): string | undefined {
	if (text[start] !== ',') return undefined
	let depth = 1
	for (let index = start + 1; index < text.length; index++) {
		if (text[index] === '(') depth++
		else if (text[index] === ')' && --depth === 0)
			return text
				.slice(start + 1, index)
				.replace(/\s+/g, ' ')
				.trim()
	}
	return undefined
}

let tokens: Map<string, string> | undefined

/** What can be styled of the component of a file. */
export function componentStyles(name: string, path: string, slots: readonly string[]): ComponentStyles {
	const folder = dirname(path)
	const word = kebab(name)
	const source = readTemplates(folder)
	const sheet = existsSync(`${folder}/style.css`) ? readFolder(folder, '.css') : ''
	tokens ??= readTokens()
	const fallbacks = new Map<string, Set<string>>()
	for (const match of sheet.matchAll(new RegExp(`var\\((--ui-${word}-[\\w-]+)`, 'g'))) {
		const values = fallbacks.get(match[1]!) ?? new Set()
		const value = fallback(sheet, match.index + match[0].length) ?? tokens.get(match[1]!)
		// A private variable is one of the sheet, which another prop decides.
		if (value !== undefined) values.add(value.includes('--_') ? '' : value)
		fallbacks.set(match[1]!, values)
	}
	return {
		parts: slots.map((part) => {
			const own = partClass(source, word, part)
			return own ? { name: part, class: own } : { name: part }
		}),
		variables: [...fallbacks].sort(([left], [right]) => (left < right ? -1 : 1)).map(([variable, [value, ...others]]) => (value && !others.length ? { name: variable, default: value } : { name: variable })),
	}
}
