import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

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

const withoutComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, '')

/** The sheets of a component without their comments: those of its folder and those inside it. */
function readSheets(folder: string): string {
	return (readdirSync(folder, { recursive: true }) as string[])
		.filter((file) => file.endsWith('.css'))
		.map((file) => withoutComments(readFileSync(`${folder}/${file}`, 'utf8')))
		.join('\n')
}

/** The templates of a component: those of its folder and the shared and internal ones that they import, also through another. */
function readTemplates(folder: string): string {
	const files = (readdirSync(folder, { recursive: true }) as string[]).filter((file) => file.endsWith('.meeko')).map((file) => resolve(folder, file))
	const templates = new Map<string, string>()
	// The list grows while it is walked: a shared component imports others.
	for (const path of files) {
		if (templates.has(path)) continue
		const text = withoutComments(readFileSync(path, 'utf8'))
		templates.set(path, text)
		for (const [, specifier] of text.matchAll(/from '(\.[^']+\.meeko)'/g)) if (!specifier!.endsWith('/Index.meeko')) files.push(resolve(dirname(path), specifier!))
	}
	return [...templates.values()].join('\n')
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

/** The classes of the parts of `<UIField>`, which `<UIAutoField>` hands all of its own to. */
const fieldParts = Object.fromEntries(['label', 'meta', 'description', 'content', 'error', 'hint', 'counter'].map((part) => [part, `ui-field__${part}`]))

/**
 * The parts whose element the templates of the component do not name: another component paints it, or a util gives it
 * its class. Each one says the class that its element has there.
 */
const borrowedParts: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	UIAutoField: { base: 'ui-field', ...fieldParts },
	UIHint: { icon: 'ui-icon', tooltip: 'ui-popover--role-tooltip' },
	UIIconButton: { icon: 'ui-icon', tooltip: 'ui-popover--role-tooltip' },
	UILayoutBlog: { base: 'ui-layout-default', header: 'ui-layout-default__header', main: 'ui-layout-default__main', footer: 'ui-layout-default__footer', skip: 'ui-skip-link' },
	UIModal: { base: 'ui-modal' },
	UIPopover: { base: 'ui-popover' },
	UISettingsModal: { title: 'ui-modal__title', description: 'ui-modal__description', close: 'ui-modal__close' },
	UITooltip: { base: 'ui-popover--role-tooltip' },
}

let tokens: Map<string, string> | undefined

/** What can be styled of the component of a file. */
export function componentStyles(name: string, path: string, slots: readonly string[]): ComponentStyles {
	const folder = dirname(path)
	const word = kebab(name)
	const source = readTemplates(folder)
	const sheet = existsSync(`${folder}/style.css`) ? readSheets(folder) : ''
	tokens ??= readTokens()
	// A component also reads its variables in the sheet of one it renders: the panel of `UIMenu` is a `UIPopover`.
	const rendered = [...new Set([...source.matchAll(/<UI([A-Z]\w*)/g)].map(([, other]) => `${root}/src/app/components/public/${other}`))].filter((other) => other !== folder && existsSync(`${other}/style.css`))
	const sheets = [sheet, ...rendered.map((other) => readSheets(other))].join('\n')
	const fallbacks = new Map<string, Set<string>>()
	for (const match of sheets.matchAll(new RegExp(`var\\((--ui-${word}-[\\w-]+)`, 'g'))) {
		const values = fallbacks.get(match[1]!) ?? new Set()
		const value = fallback(sheets, match.index + match[0].length) ?? tokens.get(match[1]!)
		// A private variable is one of the sheet, which another prop decides.
		if (value !== undefined) values.add(value.includes('--_') ? '' : value)
		fallbacks.set(match[1]!, values)
	}
	return {
		parts: slots.map((part) => {
			const own = borrowedParts[name]?.[part] ?? partClass(source, word, part)
			return own ? { name: part, class: own } : { name: part }
		}),
		variables: [...fallbacks].sort(([left], [right]) => (left < right ? -1 : 1)).map(([variable, [value, ...others]]) => (value && !others.length ? { name: variable, default: value } : { name: variable })),
	}
}
