// Reads a literal CSS color, for Node: `ui.tokens` (src/options.ts) checks it when the config loads. The scales are
// computed in the browser (styles/palette.css), and what the tests measure is in tests/helpers/color.mjs.

/** Un color sRGB con cada canal entre 0 y 1, sin gamma lineal (el de CSS). */
export interface Rgb {
	readonly r: number
	readonly g: number
	readonly b: number
}

/** Un color OKLCH: luminosidad de 0 a 1, croma (0 es gris) y tono en grados. */
export interface Oklch {
	readonly l: number
	readonly c: number
	readonly h: number
}

const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value))
const toGamma = (value: number): number => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055)

/** OKLCH to sRGB, unclamped: a channel out of 0…1 means a color outside the gamut of sRGB. */
function unclamped({ l, c, h }: Oklch): Rgb {
	const angle = (h * Math.PI) / 180
	const a = c * Math.cos(angle)
	const b = c * Math.sin(angle)
	const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
	return {
		r: toGamma(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
		g: toGamma(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
		b: toGamma(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
	}
}

const inGamut = (color: Rgb): boolean => [color.r, color.g, color.b].every((channel) => Number.isFinite(channel) && channel >= -1e-6 && channel <= 1 + 1e-6)

/**
 * Convierte un color OKLCH a sRGB dentro de su gama: conserva la luminosidad y el tono y reduce el croma lo justo
 * (búsqueda binaria), como el mapeo de gama de CSS Color 4 sin su tolerancia perceptual.
 */
export function fromOklch(color: Oklch): Rgb {
	if (color.l >= 1) return { r: 1, g: 1, b: 1 }
	if (color.l <= 0) return { r: 0, g: 0, b: 0 }
	const direct = unclamped(color)
	if (inGamut(direct)) return direct
	let low = 0
	let high = color.c
	for (let step = 0; step < 32; step++) {
		const middle = (low + high) / 2
		if (inGamut(unclamped({ ...color, c: middle }))) low = middle
		else high = middle
	}
	const mapped = unclamped({ ...color, c: low })
	return { r: clamp(mapped.r), g: clamp(mapped.g), b: clamp(mapped.b) }
}

// A whole static color: a hex, or one of the functions it reads with nothing inside to resolve in the browser (no
// nested function such as var() or calc(), no relative color `from …`).
const literal = /^(?:#[0-9a-z]*|(?:rgba?|hsla?|oklch)\((?!\s*from\b)[^()]*\))$/i

/**
 * Si un valor CSS es un color literal que esta biblioteca sabe leer: un color completo y estático en hex,
 * `rgb()`/`rgba()`, `hsl()`/`hsla()` u `oklch()`. Un `var(…)`, un nombre de color, cualquier otra función y uno de
 * esos colores con algo que sólo resuelve el navegador (`hsl(var(--h) 80% 50%)`, `rgb(calc(10 * 2) 0 0)`, el color
 * relativo `oklch(from … l c h)`) no lo son.
 */
export const isColorLiteral = (value: string): boolean => literal.test(value.trim())

function number(token: string, what: string, input: string): number {
	if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) throw new TypeError(`${what} must be a number in ${input}`)
	return Number(token)
}

/** A number or a percentage of `full`; `none` is 0. */
function amount(token: string, full: number, what: string, input: string): number {
	if (token === 'none') return 0
	return token.endsWith('%') ? (number(token.slice(0, -1), what, input) / 100) * full : number(token, what, input)
}

function angle(token: string, input: string): number {
	if (token === 'none') return 0
	const unit = /(deg|grad|rad|turn)$/i.exec(token)?.[1]?.toLowerCase()
	const value = number(unit ? token.slice(0, -unit.length) : token, 'the hue', input)
	const degrees = unit === 'grad' ? value * 0.9 : unit === 'rad' ? (value * 180) / Math.PI : unit === 'turn' ? value * 360 : value
	return ((degrees % 360) + 360) % 360
}

function opaque(token: string | undefined, input: string): void {
	if (token === undefined) return
	if (amount(token, 1, 'the alpha', input) !== 1) throw new TypeError(`the color must be opaque: ${input}`)
}

function hsl(h: number, s: number, l: number): Rgb {
	const f = (n: number): number => {
		const k = (n + h / 30) % 12
		return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
	}
	return { r: f(0), g: f(8), b: f(4) }
}

/**
 * Lee un color literal opaco: `#rgb`, `#rrggbb` (y con alfa `ff`), `rgb(…)`, `hsl(…)` (con comas o espacios) u
 * `oklch(…)` (fuera de la gama de sRGB, se lleva a ella reduciendo el croma).
 *
 * @throws TypeError si no es un color literal válido, si algún canal se sale de rango o si es translúcido.
 */
export function parseColor(input: string): Rgb {
	const value = input.trim().toLowerCase()
	const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1]
	if (hex) {
		const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex
		if (full.length === 8 && full.slice(6) !== 'ff') throw new TypeError(`the color must be opaque: ${input}`)
		return { r: parseInt(full.slice(0, 2), 16) / 255, g: parseInt(full.slice(2, 4), 16) / 255, b: parseInt(full.slice(4, 6), 16) / 255 }
	}
	const call = /^(rgba?|hsla?|oklch)\(\s*([^()]*?)\s*\)$/.exec(value)
	if (!call) throw new TypeError(`not a color: ${input} (use a hex, rgb(), hsl() or oklch())`)
	const [, name, body] = call as unknown as [string, string, string]
	const [channels, alpha] = body.includes('/') ? (body.split('/').map((part) => part.trim()) as [string, string]) : [body, undefined]
	const legacy = channels.includes(',')
	const tokens = legacy ? channels.split(',').map((part) => part.trim()) : channels.split(/\s+/)
	const [first, second, third, legacyAlpha] = tokens
	if (first === undefined || second === undefined || third === undefined || (tokens.length === 4 && alpha !== undefined) || tokens.length > 4) throw new TypeError(`${name}() takes three channels: ${input}`)
	// The legacy syntax, with commas, as the browsers read it: no `/`, no `none`, percentages for the saturation and the
	// lightness of hsl(), and either all numbers or all percentages in rgb(). oklch() has no legacy syntax.
	if (legacy) {
		if (alpha !== undefined || name === 'oklch') throw new TypeError(`${name}() does not take commas here: ${input}`)
		if (tokens.includes('none')) throw new TypeError(`${name}() with commas does not take none: ${input}`)
		if (name.startsWith('hsl') && !(second.endsWith('%') && third.endsWith('%'))) throw new TypeError(`hsl() with commas takes percentages for the saturation and the lightness: ${input}`)
		if (name.startsWith('rgb') && new Set([first, second, third].map((token) => token.endsWith('%'))).size > 1) throw new TypeError(`rgb() with commas takes all numbers or all percentages: ${input}`)
	}
	opaque(alpha ?? legacyAlpha, input)
	if (name.startsWith('rgb')) {
		const color = { r: amount(first, 255, 'red', input) / 255, g: amount(second, 255, 'green', input) / 255, b: amount(third, 255, 'blue', input) / 255 }
		if (![color.r, color.g, color.b].every((channel) => channel >= 0 && channel <= 1)) throw new TypeError(`rgb() channels go from 0 to 255: ${input}`)
		return color
	}
	if (name.startsWith('hsl')) {
		const saturation = amount(second, 1, 'the saturation', input) / (second.endsWith('%') ? 1 : 100)
		const lightness = amount(third, 1, 'the lightness', input) / (third.endsWith('%') ? 1 : 100)
		if (saturation < 0 || saturation > 1 || lightness < 0 || lightness > 1) throw new TypeError(`hsl() saturation and lightness go from 0% to 100%: ${input}`)
		return hsl(angle(first, input), saturation, lightness)
	}
	const color = { l: amount(first, 1, 'the lightness', input), c: amount(second, 0.4, 'the chroma', input), h: angle(third, input) }
	if (color.l < 0 || color.l > 1 || color.c < 0) throw new TypeError(`oklch() lightness goes from 0 to 1 and chroma is not negative: ${input}`)
	return fromOklch(color)
}
