import assert from 'node:assert/strict'
import test from 'node:test'

import { canCopy, copyFeedbackTime } from '../dist/app/lib/dom/clipboard.js'
import { icons } from '../dist/app/lib/theme/icons.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { renderGroup } from './helpers/group-render.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const components = ['Popover', 'Tooltip', 'IconButton', 'Button', 'CopyButton']

/** Renders in SSR a page that uses the real components, with the given contexts. */
const render = (context, template, options) => renderGroup(context, components, template, options)

/** The opening tag of the first element that matches `pattern`, and its attributes. */
function element(html, pattern) {
	const tag = html.match(new RegExp(`<${pattern}(?:\\s[^>]*)?>`))?.[0]
	assert.ok(tag, `no <${pattern}> in ${html}`)
	const attributes = Object.fromEntries([...tag.matchAll(/\s([\w:-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value ?? '']))
	return { tag, attributes, classes: (attributes.class ?? '').split(' ') }
}

test('UICopyButton waits hidden in SSR, as a neutral surface <button> with the UI text and an empty status region', async (context) => {
	const html = await render(context, '<UICopyButton value="pnpm add @meekojs/ui" />')
	const button = element(html, 'button')
	assert.equal(button.attributes.type, 'button')
	assert.equal(button.attributes['data-copy-state'], 'idle')
	// Without the script it cannot copy: hidden, keeping its place, so hydration moves nothing.
	assert.ok(button.classes.includes('ui-copy-button--waiting'), button.tag)
	const sheet = await sheetRules('components/public/CopyButton/style.css')
	assert.equal(styleOf(sheet, '.ui-copy-button--waiting').visibility, 'hidden')
	// The look of a neutral surface UIButton, and the colors of the result where the text is not on a solid.
	for (const name of ['ui-button', 'ui-copy-button', 'ui-variant-surface', 'ui-tone-neutral']) assert.ok(button.classes.includes(name), name)
	for (const state of ['copied', 'failed']) assert.equal(styleOf(sheet, `.ui-copy-button[data-copy-state='${state}']:not(.ui-variant-solid)`).color, `var(--ui-copy-button-${state}-color, var(--ui-tone-11))`)
	assert.match(html, /<button[^>]*>\s*Copiar\s*<\/button>/)
	// The live region exists from the first paint, empty: only a result is announced.
	assert.match(html, /<span role="status" class="ui-copy-button__status ui-sr-only"[^>]*><\/span>/)
	assert.doesNotMatch(html, /undefined/)
})

test('UICopyButton with iconOnly is a ghost UIIconButton named by its label, with the copy icon and a tooltip', async (context) => {
	const html = await render(context, '<UICopyButton value="secreto" iconOnly label="Copiar el token" />')
	const button = element(html, 'button')
	assert.equal(button.attributes['aria-label'], 'Copiar el token')
	assert.equal(button.attributes['data-copy-state'], 'idle')
	for (const name of ['ui-icon-button', 'ui-button--icon', 'ui-variant-ghost', 'ui-tone-neutral', 'ui-copy-button--waiting']) assert.ok(button.classes.includes(name), name)
	assert.match(html, new RegExp(`<path d="${icons.copy}"`))
	assert.match(html, /role="tooltip"[^>]*>Copiar el token<\/span>/)
	// The sheet of the result, the same as with text, reaches it.
	assert.ok(button.classes.includes('ui-copy-button'))
})

test('UICopyButton texts come from copyButton messages, and the props win over them', async (context) => {
	const english = await render(context, '<UICopyButton value="x" />', { messages: { locale: 'en' } })
	assert.match(english, /<button[^>]*>\s*Copy\s*<\/button>/)
	const own = await render(context, '<UICopyButton value="x" />', { messages: { locale: 'fr', messages: { fr: { copyButton: { copy: 'Copier' } } } } })
	assert.match(own, /<button[^>]*>\s*Copier\s*<\/button>/)
	const prop = await render(context, '<UICopyButton value="x" label="Copiar enlace" />', { messages: { locale: 'en' } })
	assert.match(prop, /<button[^>]*>\s*Copiar enlace\s*<\/button>/)
})

test('UICopyButton takes variant, color, size, radius, disabled, attributes, class and ui; ui.defaults.copyButton is validated', async (context) => {
	const html = await render(context, '<UICopyButton id="copy" value="x" variant="solid" color="danger" size="sm" radius="full" disabled class="mine" bind:ui="{ status: \'my-status\' }" />')
	const button = element(html, 'button')
	assert.equal(button.attributes.id, 'copy')
	assert.match(button.tag, /\sdisabled(?:=""|\s|>)/)
	for (const name of ['ui-variant-solid', 'ui-tone-danger', 'ui-size-sm', 'ui-radius-full', 'mine']) assert.ok(button.classes.includes(name), name)
	// On a solid the result keeps the color of the solid: the rule of the state color leaves it out.
	assert.ok(button.classes.includes('ui-variant-solid'))
	assert.match(html, /<span role="status" class="ui-copy-button__status ui-sr-only my-status"[^>]*>/)
	const defaults = { copyButton: { variant: 'outline', class: 'app-copy' } }
	validateDefaults(defaults)
	const themed = await render(context, '<UICopyButton value="x" />', { defaults })
	const outline = element(themed, 'button')
	assert.ok(outline.classes.includes('ui-variant-outline') && outline.classes.includes('ui-tone-neutral'), 'outline of ui.defaults')
	assert.ok(outline.classes.includes('app-copy'))
	assert.throws(() => validateDefaults({ copyButton: { variant: 'link' } }), /invalid defaults\.copyButton\.variant/)
	assert.throws(() => validateDefaults({ copyButton: { shape: 'pill' } }), /unknown option defaults\.copyButton\.shape/)
	const tinted = element(await render(context, '<UICopyButton value="x" iconOnly label="Copiar" />', { defaults: { copyButton: { color: 'primary', variant: 'soft' } } }), 'button')
	for (const name of ['ui-variant-soft', 'ui-tone-primary', 'ui-button--icon']) assert.ok(tinted.classes.includes(name), name)
	assert.throws(() => validateDefaults({ copyButton: { ui: { icon: 'x' } } }), /unknown slot icon in defaults\.copyButton\.ui/)
})

test('UICopyButton passes a font size of the instance to the button it paints', async (context) => {
	const text = element(await render(context, '<UICopyButton value="x" class="text-sm" />'), 'button')
	// Breaking in 3.0: on the text button `text-sm` also changes the line height, since that of the sheet is under the utilities.
	assert.ok(text.classes.includes('text-sm') && text.classes.includes('ui-button'), text.classes.join(' '))
	// The icon button too.
	const icon = element(await render(context, '<UICopyButton value="x" iconOnly label="Copiar" class="text-sm" />'), 'button')
	assert.ok(icon.classes.includes('text-sm') && icon.classes.includes('ui-button--icon'), icon.classes.join(' '))
})

test('canCopy is false on the server and the feedback lasts as long as that of a code block', () => {
	assert.equal(canCopy(), typeof document !== 'undefined')
	assert.equal(copyFeedbackTime, 1600)
})
