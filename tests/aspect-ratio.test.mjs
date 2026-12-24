import assert from 'node:assert/strict'
import test from 'node:test'

import { validateDefaults } from '../dist/module/defaults.js'
import { element, render } from './helpers/render-basic.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

const page = (context, template, options) => render(context, ['AspectRatio'], template, options)

test('UIAspectRatio is a 16/9 box by default whose content fills it and covers', async (context) => {
	const html = await page(context, '<UIAspectRatio><snippet name="default"><img src="/a.webp" alt="A" /></snippet></UIAspectRatio>')
	const box = element(html, 'div')
	assert.match(box.attributes.style, /--ui-aspect-ratio: 16 \/ 9/)
	for (const name of ['ui-component', 'ui-aspect-ratio', 'ui-radius-none']) assert.ok(box.classes.includes(name), name)
	const rules = await sheetRules('components/public/AspectRatio/style.css')
	assert.ok(underApp(rules))
	const { 'aspect-ratio': ratio, width, overflow } = styleOf(rules, '.ui-aspect-ratio')
	assert.deepEqual([ratio, width, overflow], ['var(--ui-aspect-ratio)', '100%', 'hidden'])
	assert.equal(styleOf(rules, '.ui-aspect-ratio > :is(img, video, iframe, canvas, svg)')['object-fit'], 'cover')
	assert.match(html, /<img src="\/a\.webp" alt="A"/)
})

test('UIAspectRatio takes a number or a fraction, and a bad number falls back to 16/9', async (context) => {
	assert.match(element(await page(context, '<UIAspectRatio bind:ratio="1.5" />'), 'div').attributes.style, /--ui-aspect-ratio: 1\.5$/)
	assert.match(element(await page(context, '<UIAspectRatio ratio="4/3" />'), 'div').attributes.style, /--ui-aspect-ratio: 4 \/ 3$/)
	assert.match(element(await page(context, '<UIAspectRatio bind:ratio="0" />'), 'div').attributes.style, /--ui-aspect-ratio: 16 \/ 9$/)
})

test('UIAspectRatio radius rounds the box, and class and ui reach it', async (context) => {
	const box = element(await page(context, '<UIAspectRatio radius="lg" class="mine" bind:ui="{ base: \'my-base\' }" />'), 'div')
	for (const name of ['ui-radius-lg', 'mine', 'my-base']) assert.ok(box.classes.includes(name), name)
	assert.ok(!box.classes.includes('ui-radius-none'))
})

test('ui.defaults.aspectRatio gives radius, class and ui, the instance wins, and it is validated', async (context) => {
	const defaults = { aspectRatio: { radius: 'xl', class: 'app-ratio' } }
	validateDefaults(defaults)
	const themed = element(await page(context, '<UIAspectRatio />', { defaults }), 'div')
	assert.ok(themed.classes.includes('ui-radius-xl') && themed.classes.includes('app-ratio'))
	assert.ok(element(await page(context, '<UIAspectRatio radius="sm" />', { defaults }), 'div').classes.includes('ui-radius-sm'))
	assert.throws(() => validateDefaults({ aspectRatio: { ratio: '1/1' } }), /unknown option defaults\.aspectRatio\.ratio/)
	assert.throws(() => validateDefaults({ aspectRatio: { radius: 'huge' } }), /invalid defaults\.aspectRatio\.radius/)
})
