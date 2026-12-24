import assert from 'node:assert/strict'
import test from 'node:test'

import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

test('UICard reads --ui-card-*, and its padding and sizes are the fallback', async () => {
	const card = await sheetRules('components/public/Card/style.css')
	for (const [padding, token] of Object.entries({ none: 'space-0', sm: 'space-3', md: 'space-5', lg: 'space-6' })) assert.equal(styleOf(card, `.ui-card--padding-${padding}`)['--card-padding'], `var(--ui-card-padding, var(--ui-${token}))`)
	assert.equal(styleOf(card, ':where(.ui-card__header) :where(h1, h2, h3, h4, h5, h6)')['font-size'], 'var(--ui-card-title-size, var(--ui-font-size-xl))')
	assert.match(styleOf(card, '.ui-card__header').gap, /^var\(--ui-card-header-gap, var\(--ui-space-1-5\)\)/)
	assert.equal(styleOf(card, '.ui-card__description')['font-size'], 'var(--ui-card-description-size, var(--ui-font-size-md))')
})

test('UIStat reads --ui-stat-*, and its sizes are the fallback', async () => {
	const stat = await sheetRules('components/public/Stat/style.css')
	const value = styleOf(stat, '.ui-stat__value')
	assert.equal(value['font-size'], 'var(--ui-stat-value-size, var(--ui-font-size-2xl))')
	assert.equal(value['font-weight'], 'var(--ui-stat-value-weight, var(--ui-font-weight-semibold))')
	assert.equal(styleOf(stat, '.ui-stat__label')['font-size'], 'var(--ui-stat-label-size, var(--ui-font-size-sm))')
	assert.equal(styleOf(stat, '.ui-stat__detail')['font-size'], 'var(--ui-stat-detail-size, var(--ui-font-size-sm))')
	assert.equal(styleOf(stat, '.ui-stat').gap, 'var(--ui-stat-gap, var(--ui-space-1))')
})

test('UITable reads --ui-table-* and density gives the fallback of the padding', async () => {
	const table = await sheetRules('components/public/Table/style.css')
	for (const [density, [x, y]] of Object.entries({ compact: ['2', '1'], normal: ['3', '2'], comfortable: ['3', '4'] })) {
		const cell = styleOf(table, `.ui-table--density-${density}`)
		assert.deepEqual([cell['--_cell-x'], cell['--_cell-y']], [`var(--ui-space-${x})`, `var(--ui-space-${y})`], density)
	}
	for (const part of ['header-cell', 'cell', 'footer-cell']) assert.equal(styleOf(table, `.ui-table__${part}`).padding, 'var(--ui-table-cell-padding-y, var(--_cell-y)) var(--ui-table-cell-padding-x, var(--_cell-x))', part)
	assert.equal(styleOf(table, '.ui-table__table')['font-size'], 'var(--ui-table-font-size, var(--ui-font-size-md))')
	const header = styleOf(table, '.ui-table__header-cell')
	assert.deepEqual([header['background-color'], header.color], ['var(--ui-table-header-background, transparent)', 'var(--ui-table-header-color, var(--ui-foreground-muted))'])
	assert.equal(styleOf(table, '.ui-table__footer-cell')['background-color'], 'var(--ui-table-footer-background, transparent)')
})

test('UIButton reads --ui-button-text-transform and --ui-button-tracking', async () => {
	const button = styleOf(await sheetRules('components/public/Button/style.css'), '.ui-button')
	assert.equal(button['letter-spacing'], 'var(--ui-button-tracking, var(--ui-tracking-snug))')
	assert.equal(button['text-transform'], 'var(--ui-button-text-transform, none)')
})

test('UIMenu reads --ui-menu-* and its panel reads --ui-menu-min-width', async () => {
	const menu = await sheetRules('components/public/Menu/style.css')
	assert.equal(styleOf(menu, '.ui-menu__item').gap, 'var(--ui-menu-gap, var(--ui-space-2))')
	assert.equal(styleOf(menu, '.ui-menu__item')['font-size'], 'var(--ui-menu-font-size, inherit)')
	assert.equal(styleOf(menu, '.ui-menu__icon').color, 'var(--ui-menu-icon-color, inherit)')
	assert.equal(styleOf(await sheetRules('components/public/Popover/style.css'), '.ui-popover--role-menu')['min-width'], 'var(--ui-menu-min-width, var(--ui-page-aside-width))')
})

test('UIToggleGroup underline reads --ui-toggle-group-gap; the joined looks do not', async () => {
	assert.equal(styleOf(await sheetRules('components/public/ToggleGroup/style.css'), '.ui-toggle-group--variant-underline').gap, 'var(--ui-toggle-group-gap, var(--ui-space-1))')
	assert.ok(!(await sheetRules('styles/shared/joined.css')).some(({ declarations }) => 'gap' in declarations))
})
