import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/defaults.js'
import { attribute, classes, renderGroup, tag } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const joined = await sheetRules('styles/shared/joined.css')
/** A child that takes part: not the content of a popover nor the announcement of a copy button. */
const child = ':not([popover], .sr-only, .ui-sr-only)'
const row = `.ui-joined:not(.ui-joined--vertical) > ${child}`
const column = `.ui-joined--vertical > ${child}`

test('UIButtonGroup is a role="group" that joins its children with its classes, and the children are not touched', async (context) => {
	const html = await renderGroup(context, ['ButtonGroup'], '<UIButtonGroup label="Paginación"><button>Anterior</button><button>Siguiente</button></UIButtonGroup>')
	const group = tag(html, /^<div/)
	assert.equal(attribute(group, 'role'), 'group')
	assert.equal(attribute(group, 'aria-label'), 'Paginación')
	assert.deepEqual(classes(group), ['ui-component', 'ui-button-group', 'ui-joined'])
	assert.equal(styleOf(joined, `${row} ~ ${child}`)['margin-inline-start'], 'calc(var(--ui-border-width) * -1)')
	assert.equal(styleOf(joined, `${row} ~ ${child}`)['border-start-start-radius'], '0')
	assert.equal(styleOf(joined, `${row}:has(~ ${child})`)['border-end-end-radius'], '0')
	// The children keep their markup: the group does not add classes or attributes to them.
	assert.match(html, /<button>Anterior<\/button><button>Siguiente<\/button>/)
})

test('UIButtonGroup stacks with orientation="vertical" and draws the divider only with `divided`', async (context) => {
	const html = await renderGroup(context, ['ButtonGroup'], '<UIButtonGroup orientation="vertical" divided><button>A</button></UIButtonGroup>')
	assert.deepEqual(classes(tag(html, /^<div/)), ['ui-component', 'ui-button-group', 'ui-joined', 'ui-joined--vertical', 'ui-joined--divided'])
	assert.equal(styleOf(joined, '.ui-joined--vertical')['flex-direction'], 'column')
	assert.equal(styleOf(joined, `${column} ~ ${child}`)['margin-block-start'], 'calc(var(--ui-border-width) * -1)')
	assert.equal(styleOf(joined, `${column} ~ ${child}`)['margin-inline-start'], undefined)
	assert.match(styleOf(joined, `.ui-joined--divided.ui-joined--vertical > ${child} ~ ${child}`)['border-block-start-color'], /^color-mix/)
	assert.match(styleOf(joined, `.ui-joined--divided:not(.ui-joined--vertical) > ${child} ~ ${child}`)['border-inline-start-color'], /^color-mix/)
})

test('the group leaves out popovers and screen-reader parts, and raises the child that has the focus', () => {
	assert.equal(styleOf(joined, `.ui-joined > ${child}:hover`)['z-index'], '10')
	assert.equal(styleOf(joined, `.ui-joined > ${child}:focus-within`)['z-index'], '20')
})

test('UIButtonGroup takes labelledBy, class and rest attributes, and ui.defaults.buttonGroup', async (context) => {
	assert.doesNotThrow(() => validateDefaults({ buttonGroup: { class: 'mine' } }))
	const html = await renderGroup(context, ['ButtonGroup'], '<UIButtonGroup labelledBy="title" class="own" id="g"><button>A</button></UIButtonGroup>', { defaults: { buttonGroup: { class: 'mine' } } })
	const group = tag(html, /^<div/)
	assert.equal(attribute(group, 'aria-labelledby'), 'title')
	assert.equal(attribute(group, 'id'), 'g')
	assert.ok(classes(group).includes('own'))
	assert.ok(classes(group).includes('mine'))
})
