import assert from 'node:assert/strict'
import test from 'node:test'

import { itemIcon } from '../dist/app/lib/theme/icons.js'
import { strokeOf } from './helpers/icons.mjs'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template) => render(context, ['Icon', 'Popover', 'Menu'], template)
const paths = (html) => [...html.matchAll(/<path d="([^"]*)"/g)].map(([, d]) => d)

test('UIMenu: the icon of an item is a name of the package or a stroke, and a name of a collection draws nothing', async (context) => {
	const items = `[{ label: 'A', icon: 'close' }, { label: 'B', icon: 'M2 2h4' }, { label: 'C', icon: 'lucide:pencil' }]`
	const html = await page(context, `<UIMenu open bind:items="${items}" />`)
	const drawn = paths(html)
	assert.ok(drawn.includes(strokeOf('close')) && drawn.includes('M2 2h4'))
	assert.ok(!drawn.includes('lucide:pencil'), 'a name is not a stroke: no broken <path>')
})

test('UIMenu: the icon snippet paints the icon of each item that has one', async (context) => {
	const html = await page(context, `<UIMenu open bind:items="[{ label: 'Editar', icon: 'lucide:pencil' }, { label: 'Sin icono' }]"><snippet name="icon" params="item"><i bind:data-icon="item.icon"></i></snippet></UIMenu>`)
	assert.equal([...html.matchAll(/<i data-icon="([^"]*)"/g)].map(([, name]) => name).join(), 'lucide:pencil')
	assert.ok(!paths(html).includes('lucide:pencil'))
})

test('UIMenu and UIPopover: tooltip puts a hint over the trigger without taking its popover attributes', async (context) => {
	const menu = element(await page(context, `<UIMenu tooltip="Más acciones" tooltipPlacement="bottom" bind:items="[{ label: 'A' }]" />`), 'button')
	const html = await page(context, `<UIPopover tooltip="Filtros"><snippet name="trigger">Filtrar</snippet>Contenido</UIPopover>`)
	const popover = element(html, 'button')
	for (const trigger of [menu, popover]) {
		assert.ok(trigger.attributes['aria-describedby'] && trigger.attributes.interestfor, 'the trigger carries the attributes of the hint')
		assert.ok(trigger.attributes.popovertarget && trigger.attributes['aria-expanded'], 'and keeps those of the popover')
	}
	assert.match(html, new RegExp(`<span[^>]*id="${popover.attributes.interestfor}"[^>]*>Filtros</span>`))
	const plain = element(await page(context, `<UIPopover><snippet name="trigger">Filtrar</snippet>Contenido</UIPopover>`), 'button')
	assert.equal(plain.attributes['aria-describedby'], undefined, 'without `tooltip` there is no hint')
})

test('itemIcon: a name of the package and a stroke go as they are, and anything else draws nothing', () => {
	for (const [icon, expected] of [
		['close', 'close'],
		['M8 3v10M3 8h10', 'M8 3v10M3 8h10'],
		['m3.5 8.5 3 3 6-7', 'm3.5 8.5 3 3 6-7'],
		['M 2 2h4', 'M 2 2h4'],
		['M-1.5 2h4', 'M-1.5 2h4'],
		['menuu', undefined],
		['menu2', undefined],
		['pencil', undefined],
		['lucide:pencil', undefined],
		['M', undefined],
		['', undefined],
		[undefined, undefined],
	])
		assert.equal(itemIcon(icon, 'UIMenu'), expected, String(icon))
})

test('UIMenu: a danger or auto item is a tone with its steps, a neutral one reads the context', async (context) => {
	const html = await page(context, `<UIMenu open bind:items="[{ label: 'A' }, { label: 'B', color: 'danger' }, { label: 'C', color: 'auto' }, { separator: true }]" />`)
	const [plain, danger, auto] = [...html.matchAll(/<button[^>]*role="menuitem"[^>]*>/g)].map(([tag]) => /class="([^"]*)"/.exec(tag)[1].split(' '))
	assert.ok(!plain.some((name) => name.startsWith('ui-tone-') || name === 'ui-menu__item--tinted'))
	assert.ok(danger.includes('ui-tone-danger') && danger.includes('ui-menu__item--tinted'))
	assert.ok(auto.includes('ui-tone-auto') && auto.includes('ui-menu__item--tinted'))
	const rules = await sheetRules('components/public/Menu/style.css')
	assert.ok(underApp(rules))
	assert.equal(styleOf(rules, '.ui-menu__item--tinted').color, 'var(--ui-tone-11)')
	// Under the pointer and the focus, unless it is disabled.
	for (const state of [':focus', ':hover']) assert.equal(rules.find(({ selector }) => selector === `.ui-menu__item--tinted:not([aria-disabled='true'])${state}`).declarations['background-color'], 'var(--ui-tone-3)', state)
	assert.equal(styleOf(rules, '.ui-menu__separator')['background-color'], 'var(--ui-border)')
	const forced = rules.find(({ selector, media }) => selector === '.ui-menu__separator' && media === '(forced-colors: active)')
	assert.deepEqual(forced?.declarations, { 'forced-color-adjust': 'none', 'background-color': 'CanvasText' }, 'the line stays with forced colors')
	assert.equal(styleOf(rules, '.ui-menu__shortcut').color, 'var(--ui-foreground-muted)')
})
