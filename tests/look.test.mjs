import assert from 'node:assert/strict'
import test from 'node:test'

import { colors, elevations, look, radii, sizes, surfaceClasses, variants } from '../dist/app/lib/theme/look.js'
import { hueNames } from '../scripts/build-hues.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const [axes, tones, surfaces, hues] = await Promise.all(['styles/shared/axes.css', 'styles/tones.css', 'styles/surfaces.css', 'styles/hues.css'].map(sheetRules))
const names = (rules, selector) => rules.some((rule) => rule.selector.split(/(?=[.:\s[])/).includes(selector))

test('the values of the shared props are the documented ones, and each one has its class in the sheets', () => {
	assert.deepEqual(variants, ['solid', 'soft', 'outline', 'ghost', 'surface', 'subtle', 'link', 'plain', 'glass'])
	assert.deepEqual(colors, ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto'])
	assert.deepEqual(sizes, ['xs', 'sm', 'md', 'lg', 'xl'])
	assert.deepEqual(radii, ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'full'])
	// `plain` paints nothing: it has no rule.
	const declared = { 'ui-variant': variants.filter((variant) => variant !== 'plain'), 'ui-size': sizes, 'ui-radius': radii, 'ui-elevation': elevations }
	for (const [prefix, values] of Object.entries(declared)) for (const value of values) assert.ok(names(axes, `.${prefix}-${value}`), `${prefix}-${value}`)
	for (const color of colors) assert.ok(names(tones, `.ui-tone-${color}`), `ui-tone-${color}`)
})

test('the class of a prop is the one of the instance, then of ui.defaults, then of the component', () => {
	const base = { variant: 'soft', color: 'neutral', radius: 'full', size: undefined }
	assert.equal(look({}, undefined, base), 'ui-variant-soft ui-tone-neutral ui-radius-full')
	assert.equal(look({ size: 'lg' }, { variant: 'solid', color: 'info' }, base), 'ui-variant-solid ui-tone-info ui-radius-full ui-size-lg')
	assert.equal(look({ variant: 'outline' }, { variant: 'solid' }, base), 'ui-variant-outline ui-tone-neutral ui-radius-full')
	assert.equal(look({ label: 'A', elevation: 'md' }, undefined, base), 'ui-variant-soft ui-tone-neutral ui-radius-full', 'a prop that the component does not have is not a class')
})

test('a treatment paints with the tone of its element: no rule names a pair of color and treatment', () => {
	const solid = styleOf(axes, '.ui-variant-solid')
	assert.deepEqual([solid['background-color'], solid.color], ['var(--ui-tone-9)', 'var(--ui-tone-contrast)'])
	for (const { selector } of axes) assert.doesNotMatch(selector, /\.ui-variant-\w+\S*\.ui-tone-(?!neutral)/, selector)
})

test('a colored surface paints its root and declares its context inside; a neutral one is the surface of the page', () => {
	assert.deepEqual(surfaceClasses('solid', 'danger'), { root: 'ui-paint-solid', content: 'ui-context-solid' })
	assert.deepEqual(surfaceClasses('surface', 'info'), { root: 'ui-paint-subtle', content: 'ui-context-subtle' })
	assert.deepEqual(surfaceClasses('solid', 'neutral'), { root: 'ui-paint-solid', content: 'ui-context-solid' })
	assert.deepEqual(surfaceClasses('soft', 'neutral'), { root: 'ui-surface-neutral', content: undefined })
	for (const variant of ['outline', 'glass', 'plain']) assert.deepEqual(surfaceClasses(variant, 'danger'), { root: undefined, content: undefined }, variant)
	for (const family of ['solid', 'soft', 'subtle']) for (const kind of ['paint', 'context']) assert.ok(names(surfaces, `.ui-${kind}-${family}`), `ui-${kind}-${family}`)
})

test('the raw hues are the scales of Radix Colors, each one a tone of @meekojs/ui/hues apart from the semantic colors', () => {
	assert.equal(hueNames.length, 31)
	assert.deepEqual(
		colors.filter((color) => hueNames.includes(color)),
		[],
	)
	for (const hue of hueNames) assert.equal(styleOf(hues, `.ui-tone-${hue}`)['--ui-tone-1'], `var(--color-${hue}-1)`)
})
