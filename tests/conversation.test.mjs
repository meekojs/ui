import { effect } from '@meekojs/meeko'
import assert from 'node:assert/strict'
import test, { mock } from 'node:test'

import { formatMessageTime, messageClock, messageTimeInterval, startMessageClock } from '../dist/app/utils/message-time.js'
import { element, render } from './helpers/render-basic.mjs'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const bubbleSheet = () => sheetRules('components/Bubble/style.css')

test('a bubble paints with its variant and squares the corner of the author', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Bubble', '<Component variant="primary" align="end" class="mine" id="b">Hola</Component>')
	assert.match(html, /^<div(?=[^>]*\sid="b")(?=[^>]*class="[^"]*\btone-primary\b[^"]*\bui-paint-solid\b)(?=[^>]*class="[^"]*\bui-bubble--align-end\b)(?=[^>]*class="[^"]* mine")/)
	assert.match(html, /<div[^>]*class="[^"]*\bui-context-solid\b[^"]*"[^>]*>\s*Hola\s*<\/div>/, 'the content declares the context of the solid')
	assert.doesNotMatch(html, /<button\b/, 'no fold button without `collapsible`')
	const rules = await bubbleSheet()
	assert.equal(styleOf(rules, '.ui-bubble--variant-default')['border-color'], 'var(--ui-border)')
	assert.equal(styleOf(rules, '.ui-bubble--variant-danger')['border-color'], 'var(--ui-tone-7)')
	assert.equal(styleOf(rules, '.ui-bubble')['border'], 'var(--ui-border-width) solid transparent', 'an outline one has no background')
	assert.equal(styleOf(rules, '.ui-bubble--align-start')['border-end-start-radius'], 'var(--ui-radius-sm)')
	assert.equal(styleOf(rules, '.ui-bubble--align-end')['border-end-end-radius'], 'var(--ui-radius-sm)')
	for (const [variant, expected] of [
		['soft', ['tone-neutral', 'ui-paint-soft', 'ui-context-soft']],
		['danger', ['tone-danger', 'ui-paint-soft', 'ui-context-soft']],
	]) {
		const painted = await renderComponent(context, 'Bubble', `<Component variant="${variant}">Hola</Component>`)
		for (const name of expected) assert.match(painted, new RegExp(`(?<![\\w-])${name}(?![\\w-])`), `${variant}: ${name}`)
	}
})

test('a painted bubble takes its text from its paint, not from the surface around it', async () => {
	// A color on the root of a painted bubble would win over the one of `ui-paint-*`, which is in an earlier layer.
	const rules = await bubbleSheet()
	for (const variant of ['primary', 'soft', 'danger'])
		assert.ok(
			rules.every(({ selector, declarations }) => !['.ui-bubble', `.ui-bubble--variant-${variant}`].includes(selector) || (!declarations.color && !declarations['background-color'])),
			variant,
		)
	for (const variant of ['default', 'outline', 'ghost']) assert.equal(styleOf(rules, `.ui-bubble--variant-${variant}`).color, 'var(--ui-foreground)', variant)
})

test('a bubble hangs its reactions from the lower border and leaves room for them', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Bubble', '<Component>Hola<snippet name="reactions"><span data-chip="1">+1</span></snippet></Component>')
	assert.match(html, /^<div[^>]*class="[^"]*\bui-bubble--reactions\b/)
	assert.match(html, /<div[^>]*class="ui-bubble__reactions"[^>]*>\s*<span data-chip="1">/)
	const rules = await bubbleSheet()
	assert.equal(styleOf(rules, '.ui-bubble--reactions')['margin-block-end'], 'var(--ui-space-3)')
	const chips = styleOf(rules, '.ui-bubble__reactions')
	assert.deepEqual([chips.position, chips.top, styleOf(rules, '.ui-bubble--align-start > .ui-bubble__reactions')['inset-inline-start']], ['absolute', '100%', 'var(--ui-space-3)'])
})

test('a collapsible bubble shows everything on the server and exposes the lines as a custom property', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Bubble', '<Component collapsible bind:maxLines="3">Texto largo</Component>')
	assert.match(html, /^<div[^>]*style="--ui-bubble-lines: 3"/)
	assert.doesNotMatch(html, /data-clamped/, 'not folded before the browser measures it')
	assert.doesNotMatch(html, /<button\b/)
})

test('a group of bubbles is a role="group" that chains the corners of the author', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'BubbleGroup', '<Component align="end" aria-label="Luis"><Bubble align="end">Uno</Bubble><Bubble align="end">Dos</Bubble></Component>', { also: ['Bubble'] })
	assert.match(html, /^<div(?=[^>]*\srole="group")(?=[^>]*\saria-label="Luis")[^>]*class="[^"]*\bui-bubble-group--align-end\b/)
	assert.equal([...html.matchAll(/>(Uno|Dos)</g)].length, 2)
	const rules = await sheetRules('components/Bubble/Group/style.css')
	assert.equal(styleOf(rules, '.ui-bubble-group--align-start > :not(:last-child)')['border-end-start-radius'], 'var(--ui-radius-sm)')
})

test('a message is an article named by its author, with a time element and its footer', { timeout: 30_000 }, async (context) => {
	const html = await renderComponent(context, 'Message', '<Component author="Ana Pérez" time="2026-12-04T14:03:00Z" status="read" align="end"><p>Hola</p><snippet name="actions"><button type="button">Copiar</button></snippet></Component>')
	assert.match(html, /^<article(?=[^>]*\saria-labelledby="([^"]+)")[^>]*class="[^"]*\bui-message--align-end\b/)
	const id = /aria-labelledby="([^"]+)"/.exec(html)[1]
	assert.match(html, new RegExp(`<span[^>]*\\sid="${id}"[^>]*>Ana Pérez</span>`))
	assert.match(html, /<time[^>]*\sdatetime="2026-12-04T14:03:00Z"[^>]*>14:03<\/time>/, 'the server writes the time in UTC')
	assert.match(html, /<span[^>]*data-status="read"[^>]*>Leído<\/span>/)
	assert.match(html, /<div[^>]*class="ui-message__actions"[^>]*>\s*<button type="button">Copiar<\/button>/)
	const rules = await sheetRules('components/Message/style.css')
	assert.equal(styleOf(rules, '.ui-message--align-end')['flex-direction'], 'row-reverse')
	assert.equal(styleOf(rules, '.ui-message__actions').opacity, 'var(--ui-opacity-hidden)', 'they wait out of sight, still reachable')
	assert.equal(styleOf(rules, '.ui-message:focus-within > .ui-message__body > .ui-message__footer > .ui-message__actions').opacity, 'var(--ui-opacity-visible)')
	assert.match(html, /aria-hidden="true"/, 'the avatar is decorative: the name is already beside it')
	assert.doesNotMatch(html, /role="(?:log|list)"/, 'the log belongs to the container')
})

test('a message without an author takes the label, and a continued one drops the avatar and hides the header from sight', { timeout: 30_000 }, async (context) => {
	const bare = await renderComponent(context, 'Message', '<Component label="Mensaje del sistema" time="2026-12-04T14:03:00Z" timeZone="Europe/Madrid">Hola</Component>')
	assert.match(bare, /^<article(?=[^>]*\saria-label="Mensaje del sistema")/)
	assert.doesNotMatch(bare, /aria-labelledby/)
	assert.match(bare, />15:03<\/time>/, 'timeZone')
	const continued = await renderComponent(context, 'Message', '<Component author="Ana" continued time="2026-12-04T14:03:00Z">Hola</Component>')
	assert.match(continued, /<header[^>]*class="[^"]*\bui-sr-only\b/)
	assert.doesNotMatch(continued, /<img\b|<svg\b/)
	const byDefault = await render(context, ['Message'], '<UIMessage author="Ana">Hola</UIMessage>', { defaults: { message: { continued: true } } })
	assert.doesNotMatch(byDefault, /ui-avatar\b/, 'also when ui.defaults says so')
	assert.equal(styleOf(await sheetRules('components/Message/style.css'), '.ui-message--align-end > .ui-message__body > .ui-message__footer')['justify-content'], 'flex-end')
})

test('formatMessageTime writes the time with Intl for the locale and the zone', () => {
	assert.equal(formatMessageTime('2026-12-04T14:03:00Z', 'time', 'es', 'UTC'), '14:03')
	assert.match(formatMessageTime('2026-12-04T14:03:00Z', 'date', 'en', 'UTC'), /Dec 4, 2026/)
	const now = Date.parse('2026-12-04T14:08:00Z')
	assert.match(formatMessageTime('2026-12-04T14:03:00Z', 'relative', 'en', 'UTC', now), /5 minutes ago/)
	assert.match(formatMessageTime('2026-12-03T14:03:00Z', 'relative', 'en', 'UTC', now), /yesterday/)
	assert.equal(formatMessageTime('nope', 'time', 'es'), 'nope')
})

/** A document that only knows what the clock of the messages asks of it: if it is hidden and when that changes. */
function fakeDocument() {
	const listeners = new Set()
	const document = {
		hidden: false,
		addEventListener: (_type, listener) => listeners.add(listener),
		removeEventListener: (_type, listener) => listeners.delete(listener),
		show() {
			document.hidden = false
			for (const listener of listeners) listener()
		},
		listeners,
	}
	return document
}

test('the relative times of all the messages share one interval of a minute, which pauses while the document is hidden and ends with the last message', (context) => {
	const document = fakeDocument()
	globalThis.document = document
	context.after(() => delete globalThis.document)
	mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.parse('2026-12-04T14:08:00Z') })
	context.after(() => mock.timers.reset())
	const sent = '2026-12-04T14:03:00Z'
	const written = []
	const stop = effect(() => {
		void messageClock.value
		written.push(formatMessageTime(sent, 'relative', 'en', 'UTC'))
	})
	const first = startMessageClock()
	const second = startMessageClock()
	assert.equal(document.listeners.size, 1, 'one listener for all the messages')
	assert.deepEqual(written, ['5 minutes ago'])

	mock.timers.tick(messageTimeInterval)
	assert.deepEqual(written, ['5 minutes ago', '6 minutes ago'], 'one tick per minute, not one per message')

	document.hidden = true
	mock.timers.tick(messageTimeInterval)
	assert.equal(written.length, 2, 'nothing is written in a hidden document')
	document.show()
	assert.deepEqual(written.at(-1), '7 minutes ago', 'and it catches up when the document is visible again')

	first()
	first()
	mock.timers.tick(messageTimeInterval)
	assert.equal(written.length, 4, 'one message still subscribed keeps it running')
	second()
	assert.equal(document.listeners.size, 0)
	mock.timers.tick(messageTimeInterval * 3)
	assert.equal(written.length, 4, 'the last one clears the interval')
	stop()
})

test('a marker is static text, a live status or a separator with a label, and its icon and dots are decorative', { timeout: 30_000 }, async (context) => {
	const plain = await renderComponent(context, 'Marker', '<Component icon="info" label="Ana se unió" />')
	assert.match(plain, /^<div(?=[^>]*class="[^"]*\bui-marker\b)(?![^>]*\srole=)/)
	assert.match(plain, /<span[^>]*aria-hidden="true"[^>]*>\s*<svg[^>]*><path d="[^"]+"/)
	assert.match(plain, />Ana se unió<\/span>/)
	const live = await renderComponent(context, 'Marker', '<Component status indicator="dots" label="Luis está escribiendo" />')
	assert.match(live, /^<div[^>]*\srole="status"/)
	assert.match(live, /<span[^>]*aria-hidden="true"[^>]*>\s*<span[^>]*><\/span>\s*<span[^>]*><\/span>\s*<span[^>]*><\/span>/)
	const spinner = await renderComponent(context, 'Marker', '<Component status indicator="spinner" label="Pensando…" />', { also: ['Spinner'] })
	assert.match(spinner, /<span[^>]*aria-hidden="true"[^>]*class="[^"]*ui-spinner-ring/, 'the spinner is decorative')
	assert.equal([...spinner.matchAll(/role="status"/g)].length, 1, 'one live region, not two')
	const separator = element(await renderComponent(context, 'Marker', '<Component variant="separator" label="Ayer" />'), 'div')
	assert.ok(
		['ui-separator', 'ui-separator--orientation-horizontal', 'ui-separator--labeled'].every((name) => separator.classes.includes(name)),
		'it draws the lines of a separator with a label',
	)
	assert.equal(styleOf(await sheetRules('components/Marker/style.css'), '.ui-marker--variant-border').border, 'var(--ui-border-width) solid var(--ui-border)')
})
