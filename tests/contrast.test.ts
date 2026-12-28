import assert from 'node:assert/strict'
import { test } from 'node:test'

import { labBrands } from '../playground/app/utils/labBrands.ts'
import { contrast, paint, resolveColor, type Scheme } from './cssColors.ts'

/** What WCAG asks of a text, and of a shape or an icon that says something. */
const TEXT = 4.5
const SHAPE = 3

const schemes: Scheme[] = ['light', 'dark']

const backgrounds = ['--color-bg-level-0', '--color-bg-level-1']

/** One of each hue, dark, medium and light: any color can be a brand. */
const brands = [...labBrands.map(({ color }) => color), '#000000', '#ffffff', '#808080', ...['20%', '50%', '80%'].flatMap((lightness) => Array.from({ length: 12 }, (_, place) => `hsl(${place * 30} 90% ${lightness})`))]

const assertContrast = (ratio: number, least: number, what: string) => assert.ok(ratio >= least, `${what}: ${ratio.toFixed(2)}, and it needs ${least}`)

test('measures as WCAG does', () => {
	const [black, white, gray] = ['#000000', '#ffffff', '#767676'].map((color) => resolveColor(color, 'light')) as [Parameters<typeof contrast>[0], Parameters<typeof contrast>[0], Parameters<typeof contrast>[0]]

	assert.equal(contrast(black, white).toFixed(2), '21.00')
	assert.equal(contrast(gray, white).toFixed(2), '4.54')
})

test('every text can be read on the page and on a card, also with the pointer over it', () => {
	const texts = ['--color-text', '--color-text-muted', '--color-danger', '--color-info', '--color-success', '--color-warning']

	for (const scheme of schemes)
		for (const name of backgrounds) {
			const background = resolveColor(`var(${name})`, scheme)
			const hovered = paint(resolveColor('color-mix(in srgb, var(--color-text) 8%, transparent)', scheme), background)
			for (const text of texts) {
				const color = resolveColor(`var(${text})`, scheme)
				assertContrast(contrast(color, background), TEXT, `${text} on ${name} in ${scheme}`)
				assertContrast(contrast(color, hovered), TEXT, `${text} on ${name} with the pointer over it in ${scheme}`)
			}
		}
})

test('white can be read on the button that cannot be undone', () => {
	for (const scheme of schemes) assertContrast(contrast(resolveColor('#ffffff', scheme), resolveColor('var(--color-danger-fill)', scheme)), TEXT, `danger in ${scheme}`)
})

test('each series of a chart and the ring without a brand stand out from the page and from a card', () => {
	const shapes = [...[1, 2, 3, 4, 5, 6].map((place) => `var(--color-series-${place})`), '#6366f1']

	for (const scheme of schemes) for (const name of backgrounds) for (const shape of shapes) assertContrast(contrast(resolveColor(shape, scheme), resolveColor(`var(${name})`, scheme)), SHAPE, `${shape} on ${name} in ${scheme}`)
})

test('any color can be the brand: its button, its text and its ring can be told', () => {
	for (const brand of brands) {
		const given = { '--color-primary': brand }
		assertContrast(contrast(resolveColor('var(--color-on-primary)', 'light', given), resolveColor(brand, 'light')), TEXT, `the text on ${brand}`)
		for (const scheme of schemes)
			for (const name of backgrounds) {
				const background = resolveColor(`var(${name})`, scheme)
				assertContrast(contrast(resolveColor('var(--color-primary-text)', scheme, given), background), TEXT, `${brand} as a text on ${name} in ${scheme}`)
				assertContrast(contrast(resolveColor('var(--_loading)', scheme, given), background), SHAPE, `the ring of ${brand} on ${name} in ${scheme}`)
			}
	}
})
