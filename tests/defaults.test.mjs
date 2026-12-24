import { createRoot, provide } from '@meekojs/meeko'
import assert from 'node:assert/strict'
import test from 'node:test'

import { uiDefaultsKey, uiTheme } from '../dist/app/lib/theme/defaults.js'
import { renderGroup } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const components = ['Card', 'Table', 'Stat', 'Sparkline', 'Hint', 'Tooltip', 'Popover', 'Alert', 'Button']

const script = 'const rows = [{ id: 1, name: "Ana" }]; const columns = [{ key: "name" as const, label: "Name" }]'

/** Renders in SSR a page that uses the real components, with the given `ui.defaults`. */
const render = (context, template, defaults) => renderGroup(context, components, template, { defaults, script })

/** The class attribute of the first element that matches `pattern` (the opening tag up to the attribute). */
const classOf = (html, pattern) => html.match(new RegExp(`${pattern}[^>]*?class="([^"]*)"`))?.[1]?.split(' ') ?? []

const defaults = {
	card: { padding: 'sm', class: 'app-card', ui: { header: 'app-card-header', body: 'app-card-body' } },
	table: { density: 'compact', class: 'app-table', ui: { base: 'app-table-scroll', cell: 'app-cell' } },
	stat: { ui: { value: 'app-stat-value' } },
	alert: { class: 'app-alert', ui: { title: 'app-alert-title' } },
	button: { variant: 'ghost', color: 'neutral', radius: 'full', class: 'app-button' },
}

test('an instance without props gets the classes and variants of ui.defaults', async (context) => {
	const html = await render(context, '<UICard title="Plan">Body</UICard><UITable bind:rows="rows" bind:columns="columns" rowKey="id" /><UIStat label="Sales" value="12" /><UIAlert title="Saved" /><UIButton>Go</UIButton>', defaults)
	const card = classOf(html, '<section')
	assert.ok(card.includes('app-card'), 'class reaches the root of the card')
	assert.ok(card.includes('ui-card--padding-sm'), 'the padding of ui.defaults')
	assert.ok(classOf(html, '<header').includes('app-card-header'))
	assert.match(html, /<div class="[^"]*app-card-body"[^>]*>Body<\/div>/)
	assert.ok(classOf(html, '<table').includes('app-table'), 'the class of a table reaches the <table>, as its prop does')
	assert.ok(classOf(html, '<div tabindex="0"').includes('app-table-scroll'), 'ui.base reaches the scroll container')
	const cell = classOf(html, '<td')
	assert.ok(cell.includes('app-cell'))
	assert.ok(classOf(html, '<div tabindex="0"').includes('ui-table--density-compact'), 'the density of ui.defaults')
	assert.match(html, /<dd[^>]*class="[^"]*app-stat-value[^"]*"[^>]*>12<\/dd>/)
	assert.match(html, /class="[^"]*app-alert[^"]*"/)
	assert.match(html, /class="[^"]*app-alert-title[^"]*"[^>]*>\s*Saved/)
	const button = classOf(html, '<button')
	assert.ok(button.includes('app-button'))
	assert.ok(button.includes('ui-button') && button.includes('ui-variant-ghost') && button.includes('ui-tone-neutral'), 'the variant and the color of ui.defaults: a neutral ghost')
	assert.ok(button.includes('ui-radius-full') && !button.includes('ui-radius-md'), 'the radius of ui.defaults')
	assert.doesNotMatch(html, /undefined/)
})

test('the classes of an instance are added after those of ui.defaults, which come after those of the component', async (context) => {
	const html = await render(context, '<UICard title="Plan" class="mine" bind:ui="{ header: \'my-header\', footer: \'my-footer\' }">Body<snippet name="footer">End</snippet></UICard><UITable bind:rows="rows" bind:columns="columns" rowKey="id" class="my-table" bind:ui="{ cell: \'my-cell\' }" /><UIStat label="Sales" value="12" bind:ui="{ value: \'my-value\', label: \'my-label\' }" />', defaults)
	const card = classOf(html, '<section')
	assert.ok(card.indexOf('ui-card') >= 0 && card.indexOf('ui-card') < card.indexOf('app-card') && card.indexOf('app-card') < card.indexOf('mine'), `component, defaults and instance, in that order: ${card.join(' ')}`)
	const header = classOf(html, '<header')
	assert.ok(header.indexOf('app-card-header') < header.indexOf('my-header') && header.indexOf('app-card-header') > 0)
	assert.ok(classOf(html, '<footer').includes('my-footer'), 'a slot without defaults keeps the classes of the instance')
	const table = classOf(html, '<table')
	assert.ok(table.indexOf('app-table') < table.indexOf('my-table') && table.indexOf('app-table') >= 0)
	const cell = classOf(html, '<td')
	assert.ok(cell.indexOf('app-cell') < cell.indexOf('my-cell') && cell.indexOf('app-cell') >= 0)
	assert.match(html, /<dd[^>]*class="[^"]*app-stat-value my-value[^"]*"/)
	assert.match(html, /<dt[^>]*class="[^"]*my-label[^"]*"/)
})

test('an explicit prop wins over a variant of ui.defaults', async (context) => {
	const html = await render(context, '<UICard title="A" padding="lg">A</UICard><UICard title="B" density="compact">B</UICard><UITable bind:rows="rows" bind:columns="columns" rowKey="id" density="comfortable" /><UIButton variant="solid" color="primary" radius="sm">Go</UIButton>', { ...defaults, card: { padding: 'none', variant: 'soft' } })
	const cards = [...html.matchAll(/<section[^>]*?class="([^"]*)"/g)].map((match) => match[1].split(' '))
	assert.ok(cards[0].includes('ui-card--padding-lg'), 'padding of the instance')
	assert.ok(cards[1].includes('ui-card--padding-sm'), 'the density of the instance wins over the padding of ui.defaults')
	assert.ok(cards[0].includes('ui-variant-soft'), 'while the variant of ui.defaults still applies')
	assert.ok(!cards[0].includes('ui-variant-surface'), 'the soft of ui.defaults replaces the surface')
	const cell = classOf(html, '<td')
	const table = classOf(html, '<div tabindex="0"')
	assert.ok(cell.length && table.includes('ui-table--density-comfortable') && !table.includes('ui-table--density-compact'))
	const button = classOf(html, '<button')
	assert.ok(button.includes('ui-variant-solid') && button.includes('ui-tone-primary') && !button.includes('ui-variant-ghost') && !button.includes('ui-tone-neutral'))
	assert.ok(button.includes('ui-radius-sm') && !button.includes('ui-radius-full'))
	assert.ok(button.includes('app-button'), 'the class of ui.defaults stays')
})

test('a density of ui.defaults gives the padding of a card, and without defaults nothing changes', async (context) => {
	const dense = await render(context, '<UICard title="A">A</UICard>', { card: { density: 'comfortable' } })
	assert.ok(classOf(dense, '<section').includes('ui-card--padding-lg'))
	const plain = await render(context, '<UICard title="A" class="mine">A</UICard><UIStat label="Sales" value="12" />')
	const card = classOf(plain, '<section')
	assert.ok(card.includes('ui-card--padding-md') && card.includes('mine'))
	assert.doesNotMatch(plain, /undefined|app-/)
})

/** A card with title, description and actions, and the classes of each root. */
const actionCard = (props = '') => `<UICard title="Orders" description="Today"${props}><snippet name="actions"><UIButton>Export</UIButton></snippet>Body</UICard>`
const roots = (html) => [...html.matchAll(/<section[^>]*?class="([^"]*)"/g)].map(([, value]) => value.split(' '))
const modes = (classes) => classes.filter((name) => name.startsWith('ui-card--actions-'))

test('actionsWrap places the actions of a card beside, below or by the width of its header, without a script', async (context) => {
	const html = await render(context, [actionCard(), actionCard(' actionsWrap="inline"'), actionCard(' actionsWrap="below"'), actionCard(' actionsWrap="auto"'), '<UICard title="Plain" actionsWrap="auto">Body</UICard>'].join(''))
	const [plain, inline, below, auto, without] = roots(html)
	assert.deepEqual(plain, inline, 'inline is the default: a card without the prop does not change')
	assert.deepEqual([inline, below, auto, without].map(modes), [['ui-card--actions-inline'], ['ui-card--actions-below'], ['ui-card--actions-auto'], []])
	// The order of the DOM does not change: the title, the description and then the actions.
	for (const match of html.matchAll(/<header[\s\S]*?<\/header>/g)) if (match[0].includes('Export')) assert.match(match[0], /<h2[\s\S]*Orders[\s\S]*<p[\s\S]*Today[\s\S]*Export/)
	assert.doesNotMatch(html, /undefined/)
	const sheet = await sheetRules('components/public/Card/style.css')
	const header = (mode) => styleOf(sheet, `.ui-card--actions-${mode} > .ui-card__header`)
	const actions = (mode) => styleOf(sheet, `.ui-card--actions-${mode} > .ui-card__header > .ui-card__actions`)
	assert.equal(header('inline')['grid-template-columns'], 'minmax(0, 1fr) auto')
	assert.equal(header('inline')['column-gap'], 'var(--ui-space-4)')
	assert.deepEqual(actions('inline'), { 'justify-content': 'flex-end', 'grid-row': '1 / span 2', 'grid-column': '2' })
	assert.equal(header('inline')['container-type'], undefined, 'only auto makes the header a container')
	assert.ok(!sheet.some(({ selector, declarations }) => selector === '.ui-card--actions-below > .ui-card__header' && declarations['grid-template-columns']), 'below has a single column')
	assert.deepEqual(actions('below'), { 'padding-block-start': 'var(--ui-space-1-5)' })
	assert.equal(header('auto')['container-type'], 'inline-size')
	assert.equal(header('auto')['column-gap'], '0')
	// `styleOf` merges the rules of a container query too: the first one of the selector is the wide one.
	assert.ok(sheet.some(({ selector, declarations }) => selector === '.ui-card--actions-auto > .ui-card__header > .ui-card__actions' && declarations['margin-inline-start'] === 'var(--ui-space-4)'))
	const narrow = sheet.find(({ selector, declarations }) => selector === '.ui-card--actions-auto > .ui-card__header > .ui-card__actions' && declarations['grid-row'] === 'auto')
	assert.deepEqual(narrow.declarations, { 'justify-content': 'flex-start', 'grid-row': 'auto', 'grid-column': '1', 'margin-inline-start': '0', 'padding-block-start': 'var(--ui-space-1-5)' })
})

test('actionsWrap takes a default from ui.defaults, and the prop of the instance wins over it', async (context) => {
	const html = await render(context, actionCard() + actionCard(' actionsWrap="inline"'), { card: { actionsWrap: 'auto' } })
	const [fromDefaults, own] = roots(html)
	assert.deepEqual(modes(fromDefaults), ['ui-card--actions-auto'])
	assert.deepEqual(modes(own), ['ui-card--actions-inline'])
	const below = roots(await render(context, actionCard(), { card: { actionsWrap: 'below' } }))[0]
	assert.deepEqual(modes(below), ['ui-card--actions-below'])
})

test('uiTheme sums the classes slot by slot, follows the props and reuses the merge of the same ui', () => {
	createRoot((dispose) => {
		provide(uiDefaultsKey, { stat: { class: 'd', ui: { base: 'd-base', value: 'd-value' } } })
		let own = { class: 'i', ui: { value: 'i-value', label: 'i-label' } }
		const theme = uiTheme('stat', () => own)
		assert.equal(theme.class, 'd i')
		assert.deepEqual({ ...theme.ui }, { base: 'd-base', value: 'd-value i-value', label: 'i-label' })
		assert.equal(theme.ui, theme.ui, 'one merge for the slots that a template reads')
		own = {}
		assert.equal(theme.class, 'd')
		assert.equal(theme.ui.value, 'd-value')
		assert.equal(theme.ui.label, undefined)
		const other = uiTheme('card', () => ({ ui: { header: 'h' } }))
		assert.equal(other.class, undefined)
		assert.equal(other.ui.header, 'h')
		assert.equal(other.defaults, undefined)
		dispose()
	})
	assert.equal(uiTheme('card', () => ({})).ui.base, undefined, 'outside an application there are no defaults')
})
