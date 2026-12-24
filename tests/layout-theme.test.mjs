import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { sheetRules, styleAt, styleOf, underApp } from './helpers/ui-sheets.mjs'

const [container, header, tabs, navigationTabs, contents, code, diff, toggle, docs, dashboard, pageHeader] = await Promise.all(['Container', 'Header', 'Tabs', 'NavigationTabs', 'TableOfContents', 'CodeBlock', 'Diff', 'ThemeToggle', 'Layout/Docs', 'Layout/Dashboard', 'PageHeader'].map((name) => sheetRules(`components/public/${name}/style.css`)))
const row = await sheetRules('styles/shared/row.css')
/** The background and the text of a rule; `hover` reads it in the devices whose pointer can hover. */
const paint = ({ 'background-color': background, color }) => [background, color]
const hover = (rules, selector) => paint(styleAt(rules, '(hover: hover)', selector))

test('a container centers its size with a margin, and with center="padding" with a side padding instead', () => {
	const box = styleOf(container, '.ui-container')
	assert.deepEqual([box['margin-inline'], box.width, box['max-width'], box['padding-inline']], ['auto', '100%', 'var(--ui-container-size)', 'var(--ui-container-padding)'])
	const padded = styleOf(container, '.ui-container--center-padding')
	assert.deepEqual([padded['margin-inline'], padded['max-width'], padded['padding-inline']], ['0', 'none', 'max(var(--ui-container-padding), calc((100% - var(--ui-container-size)) / 2))'])
	assert.equal(styleOf(container, '.ui-container--gutter-none')['--ui-container-padding'], 'var(--ui-container-gutter, calc(var(--ui-space-1) * 0))')
	assert.equal(styleOf(container, '.ui-container--width-full')['--ui-container-size'], 'var(--ui-container-max-width, 100%)')
	assert.ok(underApp(container), 'the class of the consumer wins')
})

test('every container size is a token, a class and a name of Tailwind', async () => {
	const [tokens, bridge] = await Promise.all(['tokens', 'theme'].map((name) => readFile(new URL(`../src/app/styles/${name}.css`, import.meta.url), 'utf8')))
	for (const [size, length] of Object.entries({ xs: '26rem', sm: '40rem', md: '48rem', lg: '64rem', '6xl': '72rem', xl: '80rem', '2xl': '96rem', '3xl': '120rem', '4k': '240rem' })) {
		assert.ok(tokens.includes(`--ui-container-${size}: ${length};`), `${size} token`)
		assert.ok(bridge.includes(`--max-width-${size}: var(--ui-container-${size});`), `${size} in the Tailwind theme`)
		assert.equal(styleOf(container, `.ui-container--width-${size}`)['--ui-container-size'], `var(--ui-container-max-width, var(--ui-container-${size}))`)
	}
})

test('navigation links read the context: hover and selected from it, the accent for the current one', () => {
	assert.deepEqual(hover(row, '.ui-row:where(a, button, summary):where(:not(:disabled)):hover'), ['var(--ui-hover)', 'var(--ui-foreground)'])
	assert.deepEqual(paint(styleOf(row, '.ui-row[aria-current]')), ['var(--_row-current, var(--ui-accent-3))', 'var(--_row-current-color, var(--ui-foreground))'])
	assert.equal(styleOf(row, '.ui-row--nav')['--_row-current-color'], 'var(--ui-accent-11)')
	assert.deepEqual(hover(header, '.ui-header__link:hover'), ['var(--ui-hover)', 'var(--ui-foreground)'])
	assert.equal(styleOf(header, '.ui-header__link[aria-current]')['background-color'], 'var(--ui-selected)')
	const segmented = '.ui-navigation-tabs--layout-segmented .ui-navigation-tabs__link'
	assert.equal(styleOf(navigationTabs, segmented)['border-radius'], 'inherit')
	assert.deepEqual(paint(styleOf(navigationTabs, `${segmented}[aria-current]`)), ['var(--ui-accent-9)', 'var(--ui-accent-contrast)'])
	assert.equal(styleOf(navigationTabs, '.ui-navigation-tabs--layout-underline > .ui-navigation-tabs__indicator')['background-color'], 'var(--ui-accent-9)', 'the indicator is the accent of the context')
	assert.equal(styleOf(navigationTabs, '.ui-navigation-tabs--layout-underline .ui-navigation-tabs__link[aria-current]').color, 'var(--ui-accent-11)')
	assert.equal(styleOf(tabs, ".ui-tabs__tab[aria-selected='true']").color, 'var(--ui-accent-11)', 'and so is the text of the chosen tab')
	assert.equal(styleOf(tabs, '.ui-tabs__indicator')['background-color'], 'var(--ui-accent-9)')
	assert.equal(styleOf(contents, ".ui-table-of-contents__link[aria-current='location']")['border-inline-start-color'], 'var(--ui-accent-9)')
})

test('header: the bar and its menu paint the surface of their context, and only a sticky bar sticks', () => {
	for (const part of ['.ui-header', '.ui-header__menu']) assert.deepEqual(paint(styleOf(header, part)), ['var(--ui-surface)', 'var(--ui-foreground)'], part)
	assert.equal(styleOf(header, '.ui-header__bar').height, 'var(--ui-header-height)')
	assert.equal(styleOf(header, '.ui-header').position, undefined)
	assert.equal(styleOf(header, '.ui-header--sticky').position, 'sticky')
})

test('a brand that yields drops its name on a phone', async () => {
	assert.equal(styleAt(await sheetRules('styles/shared/brand.css'), '(width < 30rem)', '.ui-brand--yields > .ui-brand__name').display, 'none')
})

test('code blocks and diffs are surfaces of their own, and their verdicts are tones', () => {
	assert.deepEqual(paint(styleOf(code, '.ui-code-block')), ['var(--ui-surface)', 'var(--ui-foreground)'])
	assert.equal(styleOf(code, '.ui-code-block--verdict')['border-color'], 'var(--ui-tone-7)')
	assert.deepEqual(paint(styleOf(code, '.ui-code-block--verdict > .ui-code-block__head')), ['var(--ui-tone-3)', 'var(--ui-tone-11)'])
	assert.equal(styleOf(code, '.ui-code-block__head')['background-color'], 'var(--ui-color-code-header)', 'the code palette stays: it has its own pairs')
	assert.equal(styleOf(diff, '.ui-diff')['background-color'], 'var(--ui-surface)')
	for (const kind of ['add', 'remove']) assert.deepEqual(paint(styleOf(diff, `.ui-diff__line--kind-${kind}`)), ['var(--ui-tone-3)', 'var(--ui-foreground)'], kind)
	assert.deepEqual(paint(styleOf(diff, '.ui-diff__line--kind-hunk')), ['var(--ui-accent-3)', 'var(--ui-accent-11)'])
})

test('the docs layout has a column for each part that the page has, and the title of a page breaks anywhere', () => {
	const columns = (part) => styleOf(docs, `.ui-layout-docs__body${part}`)['grid-template-columns']
	assert.equal(columns(''), 'minmax(0, 1fr)')
	assert.equal(columns('--sidebar'), 'var(--ui-page-sidebar-width) minmax(0, 1fr)')
	assert.equal(columns('--aside'), 'minmax(0, 1fr) var(--ui-page-aside-width)')
	// A title without spaces (a URL, an identifier) wraps where it must, so it does not widen the page on a phone.
	assert.equal(styleOf(pageHeader, '.ui-page-header__title')['overflow-wrap'], 'anywhere')
	const landing = styleOf(pageHeader, '.ui-page-header--layout-landing > * > * > .ui-page-header__title')
	assert.deepEqual([landing['font-weight'], landing['letter-spacing']], ['var(--ui-font-weight-bold)', 'var(--ui-tracking-display)'])
})

test('the theme toggle is as tall as the control of its size, and fills the chosen theme with the accent or its tone', () => {
	const box = (mode) => styleOf(toggle, `.ui-theme-toggle--mode-${mode}`)['--_box']
	assert.deepEqual([box('cycle'), box('select')], ['var(--_height)', 'var(--_radio-height)'])
	const { '--_height': height, '--_radio-height': radio } = styleOf(toggle, '.ui-theme-toggle')
	assert.deepEqual([height, radio], ['var(--ui-control-height-md)', 'var(--ui-control-height-sm)'])
	const chosen = ".ui-theme-toggle__button[aria-checked='true']"
	assert.equal(styleOf(toggle, `.ui-theme-toggle--mode-select.ui-theme-toggle--variant-control.ui-tone-neutral ${chosen}`)['background-color'], 'var(--ui-accent-9)')
	assert.equal(styleOf(toggle, `.ui-theme-toggle--mode-select:is(.ui-theme-toggle--variant-control, .ui-theme-toggle--variant-solid) ${chosen}`)['background-color'], 'var(--ui-tone-9)')
})

test('every layout that measures the window reads --ui-viewport-height, which is 100dvh unless a frame sets it', async () => {
	assert.equal(styleOf(docs, '.ui-layout-docs')['min-height'], 'var(--ui-viewport-height)')
	assert.equal(styleOf(dashboard, '.ui-layout-dashboard--scroll-page')['min-height'], 'var(--ui-viewport-height)')
	assert.equal(styleOf(await sheetRules('styles/shared/window-shell.css'), '.ui-window-shell').height, 'var(--ui-viewport-height)', 'the chat, and the dashboard that scrolls its main')
	assert.match(await readFile(new URL('../src/app/styles/tokens.css', import.meta.url), 'utf8'), /--ui-viewport-height:\s*100dvh;/)
})
