// What the tests measure of a color: the contrast of WCAG 2 and OKLCH. The package only reads colors (src/color).
import { parseColor } from '../../dist/module/color.js'

const toLinear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const rgbOf = (color) => (typeof color === 'string' ? parseColor(color) : color)

/** An sRGB color as a hex of six digits, each channel rounded to 8 bits. */
export const toHex = ({ r, g, b }) =>
	`#${[r, g, b]
		.map((channel) =>
			Math.round(Math.min(1, Math.max(0, channel)) * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`

/** A literal color as a hex of six digits: `#2563EB` is `#2563eb`. */
export const normalizeColor = (input) => toHex(parseColor(input))

/** The relative luminance of WCAG 2: the weighted mean of the linear channels of sRGB. */
export function luminance(color) {
	const { r, g, b } = rgbOf(color)
	return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

/** The contrast ratio of WCAG 2 between two opaque colors, from 1 to 21. */
export function contrast(first, second) {
	const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a)
	return (high + 0.05) / (low + 0.05)
}

/** An sRGB color in OKLCH: the lightness and the chroma from 0 to 1, and the hue in degrees. */
export function toOklch(color) {
	const { r, g, b } = rgbOf(color)
	const [red, green, blue] = [toLinear(r), toLinear(g), toLinear(b)]
	const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
	const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
	const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)
	const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short
	const bb = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short
	const chroma = Math.hypot(a, bb)
	return { l: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short, c: chroma, h: chroma < 1e-7 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 }
}
