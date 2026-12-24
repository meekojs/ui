import assert from 'node:assert/strict'
import test from 'node:test'

import { buttonClass } from '../dist/app/lib/theme/look.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { attribute, classes, renderGroup, tag, tags } from './helpers/group-render.mjs'

/** The classes of a toggle: those of a button with these axes, plus its own. */
const toggleClasses = ({ variant = 'ghost', color = 'neutral', size = 'md', radius = 'md' } = {}) => [...buttonClass.split(' '), 'ui-toggle', `ui-variant-${variant}`, `ui-tone-${color}`, `ui-size-${size}`, `ui-radius-${radius}`]

test('UIToggle is a <button type="button"> that paints aria-pressed from its model, and has the look of UIButton', async (context) => {
	const html = await renderGroup(context, ['Toggle'], '<UIToggle model:pressed="on">Negrita</UIToggle><UIToggle>Suelto</UIToggle>', { script: 'const on = signal(true)' })
	const [pressed, idle] = tags(html, /^<button/)
	assert.equal(attribute(pressed, 'type'), 'button')
	assert.equal(attribute(pressed, 'aria-pressed'), 'true')
	assert.equal(attribute(idle, 'aria-pressed'), 'false')
	// No class of its own for the pressed state: the sheet of the button reads aria-pressed.
	assert.deepEqual(classes(pressed), toggleClasses())
	assert.match(html, /Negrita/)
})

test('UIToggle is quiet by default (ghost, neutral) and takes variant, color and size like UIButton', async (context) => {
	const html = await renderGroup(context, ['Toggle'], '<UIToggle variant="solid" color="primary" size="lg">A</UIToggle>')
	assert.deepEqual(classes(tag(html, /^<button/)), toggleClasses({ variant: 'solid', color: 'primary', size: 'lg' }))
})

test('UIToggle names an icon-only toggle with label and keeps disabled and rest attributes', async (context) => {
	const html = await renderGroup(context, ['Toggle'], '<UIToggle iconOnly label="Favorito" disabled id="fav"><UIIcon name="lucide:star" /></UIToggle>', { script: 'import * as UIIcon from "./Icon.meeko"' })
	const button = tag(html, /^<button/)
	assert.equal(attribute(button, 'aria-label'), 'Favorito')
	assert.equal(attribute(button, 'id'), 'fav')
	assert.match(button, /\sdisabled/)
})

test('ui.defaults.toggle sets the look of every UIToggle and its variants are validated', async (context) => {
	const defaults = { toggle: { variant: 'soft', color: 'primary', class: 'mine' } }
	assert.doesNotThrow(() => validateDefaults(defaults))
	const html = await renderGroup(context, ['Toggle'], '<UIToggle>A</UIToggle>', { defaults })
	const button = classes(tag(html, /^<button/))
	assert.ok(button.includes('mine'))
	assert.deepEqual(
		button.filter((entry) => entry !== 'mine'),
		toggleClasses({ variant: 'soft', color: 'primary' }),
	)
	assert.throws(() => validateDefaults({ toggle: { variant: 'nope' } }))
})
