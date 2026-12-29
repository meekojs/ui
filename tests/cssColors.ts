import { readFileSync } from 'node:fs'

/** The only thing of Bun that is used here: its types would be one more dependency. */
declare const Bun: { color: (input: string, format: '{rgba}') => null | { a: number; b: number; g: number; r: number } }

/** Between 0 and 1: red, green, blue and how opaque it is. */
type Color = [red: number, green: number, blue: number, alpha: number]

export type Scheme = 'dark' | 'light'

const css = readFileSync(new URL('../src/app/styles/tokens/color.css', import.meta.url), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, '')

/** Where the parenthesis that opens at `start` closes. */
const closing = (text: string, start: number) => {
	let depth = 0
	for (let place = start; place < text.length; place++) {
		if (text[place] === '(') depth++
		else if (text[place] === ')' && --depth === 0) return place
	}
	throw new Error(`Unclosed: ${text}`)
}

/** What is between the commas that are not inside of another function. */
const parts = (text: string) => {
	const found = ['']
	let depth = 0
	for (const letter of text) {
		if (letter === ',' && depth === 0) {
			found.push('')
			continue
		}
		if (letter === '(') depth++
		if (letter === ')') depth--
		found[found.length - 1] += letter
	}
	return found.map((part) => part.trim())
}

/** Changes each call to a function, from the inside of the one that is around. */
const replaceCalls = (text: string, name: string, change: (inside: string) => string): string => {
	const start = text.indexOf(`${name}(`)
	if (start === -1) return text
	const open = start + name.length
	const end = closing(text, open)
	return replaceCalls(`${text.slice(0, start)}${change(text.slice(open + 1, end))}${text.slice(end + 1)}`, name, change)
}

/** The tokens of everybody, and not those of who asks for more contrast, which come after `@media`. */
const tokens = new Map<string, string>()
for (const block of css.matchAll(/:root[^{]*\{([^@}]*)/g)) {
	for (const [, name = '', value = ''] of (block[1] ?? '').matchAll(/(--[\w-]+):\s*([^;]+);/g)) tokens.set(name, value.replaceAll(/\s+/g, ' '))
}

/** What a part of the page with `data-surface` gives, on top of them. What it takes from the page is already resolved there. */
export const surfaceTokens: Readonly<Record<string, string>> = {
	...Object.fromEntries([...tokens].filter(([name]) => /^--_(danger|info|success|warning)$/.test(name)).map(([name]) => [name, tokens.get(name.replace('--_', '--color-')) ?? ''])),
	...Object.fromEntries([...(/\[data-surface\] \{([^@}]*)/.exec(css.slice(css.lastIndexOf('[data-surface]')))?.[1] ?? '').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [name, value.replaceAll(/\s+/g, ' ')])),
}

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)

const literal = (text: string): Color => {
	const read = Bun.color(text, '{rgba}')
	if (!read) throw new Error(`Not a color: ${text}`)
	return [read.r / 255, read.g / 255, read.b / 255, read.a]
}

/** The channels of a color, with the names that `from` gives them. */
const channels = (space: string, [red, green, blue]: Color): Record<string, number> => {
	const [r, g, b] = [toLinear(red), toLinear(green), toLinear(blue)]
	if (space === 'xyz-d65') return { x: 0.4124 * r + 0.3576 * g + 0.1805 * b, y: 0.2126 * r + 0.7152 * g + 0.0722 * b, z: 0.0193 * r + 0.1192 * g + 0.9505 * b }
	const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
	const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
	const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
	const across = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short
	const along = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short
	return { c: Math.hypot(across, along), h: (Math.atan2(along, across) * 180) / Math.PI, l: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short }
}

/** `calc()` and the like, with the channels already in their place. */
const calculate = (text: string, names: Record<string, number>) => {
	const known = { ...names, calc: (value: number) => value, clamp: (low: number, value: number, high: number) => Math.max(low, Math.min(value, high)), max: Math.max, min: Math.min }
	return Number(new Function(...Object.keys(known), `return ${text}`)(...Object.values(known)))
}

/** The numbers of a color are apart by spaces, and those of `calc()` have theirs inside. */
const words = (text: string) => {
	const found = ['']
	let depth = 0
	for (const letter of text.trim()) {
		if (letter === ' ' && depth === 0) found.push('')
		else found[found.length - 1] += letter
		if (letter === '(') depth++
		if (letter === ')') depth--
	}
	return found
}

/** What the browser does with a color of `color.css`, to be able to measure it. */
export const resolveColor = (value: string, scheme: Scheme, given: Record<string, string> = {}): Color => {
	let text = replaceCalls(value, 'var', (inside) => {
		const [name = '', fallback] = parts(inside)
		const found = given[name] ?? tokens.get(name) ?? fallback
		if (found === undefined) throw new Error(`No value: ${name}`)
		return found
	})
	text = replaceCalls(text, 'light-dark', (inside) => parts(inside)[scheme === 'light' ? 0 : 1] ?? '')
	const relative = /^(color|oklch)\(from /.exec(text)
	if (!relative) return literal(text)
	const [origin = '', ...rest] = words(text.slice(relative[0].length, -1))
	const space = relative[1] === 'color' ? (rest.shift() ?? '') : 'oklch'
	const names = channels(space, resolveColor(origin, scheme, given))
	const numbers = rest.map((part) => calculate(part, names)).join(' ')
	return literal(space === 'oklch' ? `oklch(${numbers})` : `color(${space} ${numbers})`)
}

/** `over`, painted on something that is not transparent. */
export const paint = ([red, green, blue, alpha]: Color, under: Color): Color => {
	const mix = (top: number, bottom: number) => top * alpha + bottom * (1 - alpha)
	return [mix(red, under[0]), mix(green, under[1]), mix(blue, under[2]), 1]
}

const luminance = (color: Color) => channels('xyz-d65', color).y ?? 0

/** That of WCAG, from 1 to 21. */
export const contrast = (one: Color, other: Color) => {
	const [low = 0, high = 0] = [luminance(paint(one, other)), luminance(other)].sort((a, b) => a - b)
	return (high + 0.05) / (low + 0.05)
}
