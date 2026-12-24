import assert from 'node:assert/strict'
import test from 'node:test'

import { classes, renderGroup, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto']

const badge = await sheetRules('components/public/Badge/style.css')
const notice = await sheetRules('styles/shared/notice.css')

/** The classes of the root of each component of the template, in order. */
const roots = async (context, component, instances) => {
	const html = await renderGroup(context, [component], instances.map((attributes) => `<UI${component} ${attributes} />`).join(''))
	return tags(html, /^<\w+\b[^>]*class="ui-component /).map(classes)
}
const axes = (names) => names.filter((name) => /^ui-(?:variant|tone|radius|interactive)/.test(name))

test('every pair of variant and color of UIBadge and UIAvatar is a variant on the tone of the color, still under the pointer', async (context) => {
	const pairs = ['soft', 'solid', 'surface', 'outline'].flatMap((variant) => colors.map((color) => ({ variant, color })))
	for (const [component, own] of Object.entries({ Badge: 'label="A"', Avatar: 'name="Ana"' })) {
		const rendered = await roots(
			context,
			component,
			pairs.map(({ variant, color }) => `${own} variant="${variant}" color="${color}"`),
		)
		pairs.forEach(({ variant, color }, index) => assert.deepEqual(axes(rendered[index]), [`ui-variant-${variant}`, `ui-tone-${color}`, 'ui-radius-full'], `${component} ${variant}/${color}`))
	}
})

test('UIBadge is a neutral soft pill by default, with the tokens of its context and the border it always had', async (context) => {
	const [plain, square] = await roots(context, 'Badge', ['label="A"', 'label="B" radius="sm"'])
	assert.deepEqual(axes(plain), ['ui-variant-soft', 'ui-tone-neutral', 'ui-radius-full'])
	assert.ok(square.includes('ui-radius-sm') && !square.includes('ui-radius-full'))
	assert.deepEqual(styleOf(badge, '.ui-badge.ui-variant-soft.ui-tone-neutral'), { 'border-color': 'var(--ui-border)', 'background-color': 'var(--ui-control)', color: 'var(--ui-foreground-muted)' })
	const { 'font-size': size, 'line-height': leading } = styleOf(badge, '.ui-badge')
	assert.deepEqual([size, leading], ['var(--ui-font-size-xs)', 'var(--ui-line-height-snug)'])
	assert.ok(underApp(badge), 'a utility of the app wins over the badge')
})

test('UIAlert is soft by default, with the border of step 7, and neutral is the surface of the page', async (context) => {
	const [plain, danger, solid] = await roots(context, 'Alert', ['title="A"', 'title="B" color="danger"', 'title="C" variant="solid" color="danger"'])
	assert.ok(plain.includes('ui-surface-neutral') && plain.includes('ui-variant-soft') && plain.includes('ui-tone-neutral'), plain.join(' '))
	assert.ok(danger.includes('ui-paint-soft') && danger.includes('ui-tone-danger'), danger.join(' '))
	assert.ok(solid.includes('ui-paint-solid') && solid.includes('ui-variant-solid') && !solid.includes('ui-interactive'), solid.join(' '))
	assert.equal(styleOf(notice, '.ui-notice.ui-variant-soft')['border-color'], 'var(--ui-tone-7)')
	assert.deepEqual(styleOf(notice, '.ui-notice.ui-variant-soft.ui-tone-neutral'), { 'border-color': 'var(--ui-border)', 'background-color': 'var(--ui-surface)', color: 'var(--ui-foreground)' })
	assert.equal(styleOf(notice, '.ui-notice.ui-variant-solid')['--_dismiss-hover'], 'var(--ui-color-gray-a4)', 'the close button of a solid keeps its contrast')
	assert.ok(underApp(notice))
})

test('UISparkline paints step 11 of the tone of its color, the muted text when neutral, and the current color without one', async (context) => {
	const line = await sheetRules('components/public/Sparkline/style.css')
	const rendered = await roots(
		context,
		'Sparkline',
		['', ...colors.map((color) => `color="${color}"`)].map((color) => `label="A" bind:values="[1, 2, 3]" ${color}`),
	)
	const colored = (names) => names.filter((name) => /^ui-tone-|--color-/.test(name))
	assert.deepEqual(colored(rendered[0]), [], 'without a color, currentColor')
	colors.forEach((color, index) => assert.deepEqual(colored(rendered[index + 1]), color === 'neutral' ? ['ui-sparkline--color-neutral'] : [`ui-tone-${color}`, 'ui-sparkline--color-tone'], color))
	assert.equal(styleOf(line, '.ui-sparkline--color-tone').color, 'var(--ui-tone-11)')
	assert.equal(styleOf(line, '.ui-sparkline--color-neutral').color, 'var(--ui-foreground-muted)')
})
