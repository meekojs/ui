import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { labBrands } from '../playground/app/utils/labBrands.ts'
import { contrast, paint, resolveColor, type Scheme, surfaceTokens } from './cssColors.ts'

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

const texts = ['--color-text', '--color-text-muted', '--color-danger', '--color-info', '--color-success', '--color-warning']

const assertReadable = (names: readonly string[], given: Record<string, string> = {}, where = 'the page') => {
	for (const scheme of schemes)
		for (const name of backgrounds) {
			const background = resolveColor(`var(${name})`, scheme, given)
			const [red, green, blue] = resolveColor('var(--color-text)', scheme, given)
			const hovered = paint([red, green, blue, 0.08], background)
			for (const text of names) {
				const color = resolveColor(`var(${text})`, scheme, given)
				assertContrast(contrast(color, background), TEXT, `${text} on ${name} in ${scheme}, on ${where}`)
				assertContrast(contrast(color, hovered), TEXT, `${text} on ${name} with the pointer over it in ${scheme}, on ${where}`)
			}
		}
}

test('every text can be read on the page and on a card, also with the pointer over it', () => assertReadable(texts))

test('in the place of a photo that is missing, its text and its icon can be told', () => {
	for (const scheme of schemes)
		for (const name of backgrounds) {
			const fill = paint(resolveColor('var(--color-fill)', scheme), resolveColor(`var(${name})`, scheme))
			assertContrast(contrast(resolveColor('var(--color-text)', scheme), fill), TEXT, `the text on ${name} in ${scheme}`)
			assertContrast(contrast(resolveColor('var(--color-text-muted)', scheme), fill), SHAPE, `the icon on ${name} in ${scheme}`)
		}
})

test('any color can be that of a part of the page: every text can be read on it, also that of any brand and of any accent', () => {
	for (const surface of [...brands, '#f4cdd6', '#f3ece1', '#101b2e']) {
		const given = { ...surfaceTokens, '--color-surface': surface }
		assertReadable([...texts, '--color-accent'], given, surface)
		for (const brand of brands) assertReadable(['--color-primary-text'], { ...given, '--color-primary': brand }, `${surface} with the brand ${brand}`)
		for (const accent of brands) assertReadable(['--color-accent'], { ...given, '--_accent': accent }, `${surface} with the accent ${accent}`)
	}
})

test('the color of a part of the page is light in light and dark in dark, and one that is already so is not touched', () => {
	const given = (surface: string) => ({ ...surfaceTokens, '--color-surface': surface })
	const background = (surface: string, scheme: Scheme) => resolveColor('var(--color-bg-level-0)', scheme, given(surface))
	const isSame = (surface: string, scheme: Scheme) => contrast(background(surface, scheme), resolveColor(surface, scheme)) < 1.01

	assert.deepEqual([isSame('#f4cdd6', 'light'), isSame('#f4cdd6', 'dark')], [true, false])
	assert.deepEqual([isSame('#101b2e', 'light'), isSame('#101b2e', 'dark')], [false, true])
	for (const surface of brands) assert.ok(contrast(background(surface, 'light'), background(surface, 'dark')) > 7, surface)
})

test('with a color for what floats, every text can be read on it and on what is inside of it', () => {
	const sheet = readFileSync(new URL('../src/app/styles/utilities/variant.css', import.meta.url), 'utf8')
	const [, inside = ''] = /--_sunken: ([^;]+);/.exec(sheet) ?? []

	// The one that DESIGN.md says to write, and some grays and tints that an app could give.
	for (const overlay of ['light-dark(#ffffff, #191a1d)', 'light-dark(#fbfaf8, #1a1b1f)', 'light-dark(#fafbff, #101b2e)']) {
		const given = { '--color-overlay': overlay, '--color-bg-level-1': 'var(--color-overlay)', '--color-bg-level-0': inside }
		assertReadable(texts, given, overlay)
	}
})

test('white can be read on the button that cannot be undone', () => {
	for (const scheme of schemes) assertContrast(contrast(resolveColor('#ffffff', scheme), resolveColor('var(--color-danger-fill)', scheme)), TEXT, `danger in ${scheme}`)
})

test('each series of a chart and the ring without a brand stand out from the page and from a card', () => {
	const shapes = [...[1, 2, 3, 4, 5, 6].map((place) => `var(--color-series-${place})`), '#6366f1']

	for (const scheme of schemes) for (const name of backgrounds) for (const shape of shapes) assertContrast(contrast(resolveColor(shape, scheme), resolveColor(`var(${name})`, scheme)), SHAPE, `${shape} on ${name} in ${scheme}`)
})

/** What DESIGN.md says to write for the brand to reach what is chosen, its icon and the focus. */
const branded = (brand: string, surface?: string) => ({ ...(surface ? { ...surfaceTokens, '--color-surface': surface } : {}), '--color-focus': 'var(--color-primary-text)', '--color-primary': brand })
const places = [undefined, '#f4cdd6', '#101b2e']

test('any color can be that of what is chosen: its text, its icon and its shape can be told', () => {
	for (const surface of places)
		for (const brand of brands)
			for (const scheme of schemes)
				for (const name of backgrounds) {
					const given = branded(brand, surface)
					const under = resolveColor(`var(${name})`, scheme, given)
					const [red, green, blue] = resolveColor('var(--color-primary-text)', scheme, given)
					const chosen = paint([red, green, blue, 0.14], under)
					const where = `what is chosen with ${brand} on ${name} in ${scheme}, on ${surface ?? 'the page'}`
					assertContrast(contrast(resolveColor('var(--color-text)', scheme, given), chosen), TEXT, `the text of ${where}`)
					assertContrast(contrast(resolveColor('var(--color-primary-text)', scheme, given), chosen), SHAPE, `the icon of ${where}`)
					assertContrast(contrast(chosen, under), 1.1, where)
				}
})

test('the line of the focus can be told around what is inverted, which has the opposite scheme, with a color of the app and without it', () => {
	const sheet = readFileSync(new URL('../src/app/styles/utilities/variant.css', import.meta.url), 'utf8')
	const [, from = ''] = /--_outline: ([^;]+);/.exec(sheet) ?? []
	const [, line = ''] = /--_outline-color: ([^;]+);/.exec(sheet) ?? []

	for (const surface of places)
		for (const brand of brands)
			for (const scheme of schemes)
				for (const name of backgrounds)
					for (const focus of [undefined, 'var(--color-primary-text)', 'var(--color-primary)']) {
						const { '--color-focus': _, ...rest } = branded(brand, surface)
						const given = { ...rest, ...(focus && { '--color-focus': focus }), '--_outline': from }
						const drawn = resolveColor(line, scheme === 'light' ? 'dark' : 'light', given)
						assertContrast(contrast(drawn, resolveColor(`var(${name})`, scheme, given)), SHAPE, `${focus ?? 'the line by default'} with ${brand} on ${name} in ${scheme}, on ${surface ?? 'the page'}`)
					}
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
