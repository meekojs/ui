import assert from 'node:assert/strict'
import test from 'node:test'

import { traceIconPath, traceIcons, traceStatusText, traceSummary } from '../dist/app/components/public/Trace/logic.js'
import { resolveUIMessages } from '../dist/app/messages/resolve.js'
import { validateDefaults } from '../dist/module/defaults.js'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

/** The page as the browser reads its attributes: `[&>*]` is written `[&amp;&gt;*]` in the markup. */
const unescape = (html) => html.replaceAll('&amp;', '&').replaceAll('&gt;', '>')
const steps = `[
	{ id: 'plan', title: 'Planificar', description: 'Tres pasos', status: 'done', detail: 'Buscar, leer y resumir.' },
	{ id: 'search', title: 'Buscar en la web', status: 'running', href: 'https://example.com/docs', target: '_blank' },
	{ id: 'read', title: 'Leer', status: 'pending' },
	{ id: 'source', title: 'Documentación' }
]`
const sheet = () => sheetRules('components/public/Trace/style.css')
const render = async (context, attributes = '', body = '', items = steps) => unescape(await renderComponent(context, 'Trace', `<Component bind:items="${items}" ${attributes}>${body}</Component>`))
/** The opening tags of `name`, reading the quoted attributes whole: a class can hold a `>`. */
const tagsOf = (html, name) => [...html.matchAll(new RegExp(`<${name}(?:"[^"]*"|[^">])*>`, 'g'))].map((match) => match[0])
/** The markup of every `<li>` of the list, in order. */
const itemsOf = (html) =>
	html
		.split(/<li\b/)
		.slice(1)
		.map((chunk) => chunk.split('</li>')[0])

test('the summary says the step that fails, the one that runs or that the process is complete, and nothing before it starts', () => {
	const text = resolveUIMessages('es').trace
	assert.equal(traceSummary([], text), '')
	assert.equal(traceSummary([{ title: 'A', status: 'pending' }], text), '')
	assert.equal(traceSummary([{ title: 'A' }, { title: 'B' }], text), '', 'steps without status say nothing')
	assert.equal(
		traceSummary(
			[
				{ title: 'A', status: 'done' },
				{ title: 'B', status: 'running' },
				{ title: 'C', status: 'pending' },
			],
			text,
		),
		'En curso: B, paso 2 de 3',
	)
	assert.equal(
		traceSummary(
			[
				{ title: 'A', status: 'done' },
				{ title: 'B', status: 'error' },
				{ title: 'C', status: 'running' },
			],
			text,
		),
		'Error en B',
		'a failure goes before what runs',
	)
	assert.equal(
		traceSummary(
			[
				{ title: 'A', status: 'done' },
				{ title: 'B', status: 'done' },
			],
			text,
		),
		'Completados los 2 pasos',
	)
	assert.equal(traceSummary([{ title: 'A', status: 'running' }], resolveUIMessages('en').trace), 'In progress: A, step 1 of 1')
})

test('the status of a step is text, and an icon is the name of one of the package or a path', () => {
	const text = resolveUIMessages('es').trace
	assert.equal(traceStatusText('running', text), 'En curso')
	assert.equal(traceStatusText('error', text), 'Error')
	assert.equal(traceStatusText(undefined, text), undefined)
	assert.equal(traceIconPath('globe').startsWith('M8 14.25'), true)
	assert.equal(traceIconPath('M1 1h14'), 'M1 1h14')
	assert.ok(traceIcons.dot && traceIcons.done && traceIcons.error)
})

test('a trace is an ordered list named by label, with one step per item and a line to the next', { timeout: 30_000 }, async (context) => {
	const html = await render(context, 'id="trace"')
	assert.match(html, /^<div[^>]*\sid="trace"/)
	const [list] = tagsOf(html, 'ol')
	assert.match(list, /\saria-label="Pasos"/)
	assert.equal(itemsOf(html).length, 4)
	assert.equal(tagsOf(html, 'li').filter((tag) => /class="ui-trace__item[ "]/.test(tag)).length, 4)
	const lines = tagsOf(html, 'span').filter((tag) => /class="ui-trace__line[ "]/.test(tag))
	assert.equal(lines.length, 4)
	assert.ok(
		lines.every((tag) => /aria-hidden="true"/.test(tag)),
		'decorative, and the last step has none',
	)
	assert.equal(styleOf(await sheet(), '.ui-trace__item:last-child > .ui-trace__rail > .ui-trace__line').display, 'none')
	assert.match(await render(context, 'label="Razonamiento"'), /<ol[^>]*\saria-label="Razonamiento"/)
	const named = await render(context, 'labelledBy="heading"')
	assert.match(named, /<ol[^>]*\saria-labelledby="heading"/)
	assert.doesNotMatch(named, /<ol[^>]*\saria-label=/)
})

test('the status of each step is text for a reader, and only the running step is the current one', { timeout: 30_000 }, async (context) => {
	const [plan, search, read, source] = itemsOf(await render(context))
	assert.match(plan, /<span class="ui-sr-only"[^>]*>, Completado<\/span>/)
	assert.match(search, /<span class="ui-sr-only"[^>]*>, En curso<\/span>/)
	assert.match(read, /<span class="ui-sr-only"[^>]*>, Pendiente<\/span>/)
	assert.doesNotMatch(source, /sr-only/, 'a step without status says none')
	const html = await render(context)
	assert.equal([...html.matchAll(/aria-current="step"/g)].length, 1)
	assert.match(search, /^[^>]*\saria-current="step"/)
	assert.match(await render(context, '', '', `[{ id: 'a', title: 'Falla', status: 'error' }]`), /<span class="ui-sr-only"[^>]*>, Error<\/span>/)
})

test('the marker says the status: a spinner while it runs, a check when done, a cross on error and a dot while it waits', { timeout: 30_000 }, async (context) => {
	const [plan, search, read, source] = itemsOf(await render(context))
	assert.match(plan, /class="[^"]*\bui-tone-success\b[^"]*"[^>]*>\s*<svg[^>]*><path d="m3\.5 8\.5 3 3 6-7"/)
	assert.match(search, /class="[^"]*\bui-tone-primary\b[^"]*"[^>]*><span aria-hidden="true" class="[^"]*\bui-spinner-ring\b/)
	assert.match(read, new RegExp(`<path d="${traceIcons.dot.replaceAll('.', '\\.')}"`))
	assert.match(source, new RegExp(`<path d="${traceIcons.dot.replaceAll('.', '\\.')}"`))
	const error = (await render(context, '', '', `[{ id: 'a', title: 'Falla', status: 'error' }]`)).split('<li')[1]
	assert.match(error, /\bui-tone-danger\b[^"]*"[^>]*>\s*<svg[^>]*><path d="m4\.5 4\.5 7 7M11\.5 4\.5l-7 7"/)
	const rules = await sheet()
	assert.match(error, /<p class="ui-trace__title ui-tone-danger"/, 'the title of a failed step is red')
	assert.equal(styleOf(rules, '.ui-trace__title.ui-tone-danger').color, 'var(--ui-tone-11)')
	assert.match(read, /^[^>]*\sdata-status="pending"/)
	assert.equal(styleOf(rules, ".ui-trace__item[data-status='pending'] .ui-trace__title").color, 'var(--ui-foreground-muted)', 'the title of a waiting step is muted')
})

test('a step with an icon of its own shows it, and pulses instead of turning while it runs', { timeout: 30_000 }, async (context) => {
	const html = await render(context, '', '', `[{ id: 'a', title: 'Buscar', status: 'running', icon: 'globe' }, { id: 'b', title: 'Calcular', status: 'done', icon: 'M2 2h12' }]`)
	const [first, second] = itemsOf(html)
	assert.match(first, /\bui-trace__marker--pulse\b/)
	const rules = await sheet()
	assert.match(styleOf(rules, '.ui-trace__marker--pulse').animation, /^ui-trace-pulse /)
	assert.ok(rules.some(({ selector, media, declarations }) => selector === '.ui-trace__marker--pulse' && media === '(prefers-reduced-motion: reduce)' && declarations.animation === 'none'))
	assert.match(first, /<path d="M8 14\.25A6\.25/)
	assert.doesNotMatch(first, /ui-spinner-ring/)
	assert.match(second, /<path d="M2 2h12"/)
	assert.doesNotMatch(second, /ui-trace__marker--pulse/)
})

test('a step with a detail is a native <details>: its title is the summary, and the detail is its text or the snippet', { timeout: 30_000 }, async (context) => {
	const html = await render(context)
	const [plan] = itemsOf(html)
	assert.match(plan, /<details class="[^"]*"[^>]*><summary class="ui-trace__summary ui-focus-ring"/)
	const summary = styleOf(await sheet(), '.ui-trace__summary')
	assert.deepEqual([summary.cursor, summary['list-style']], ['pointer', 'none'])
	assert.match(plan, /<summary[^>]*>[\s\S]*Planificar[\s\S]*Completado[\s\S]*Tres pasos[\s\S]*<svg[^>]*ui-chevron[^>]*>/, 'the title, its status and its description are the summary, with the chevron')
	assert.match(plan, /<\/summary><div class="ui-trace__detail"[^>]*>\s*Buscar, leer y resumir\.<\/div>/)
	assert.doesNotMatch(plan, /<details[^>]*\sopen\b/)
	assert.equal([...html.matchAll(/<details\b/g)].length, 1, 'only the step that has a detail folds')
	const open = await render(context, '', '', `[{ id: 'a', title: 'Llamada', detail: 'x', open: true }]`)
	assert.match(open, /<details[^>]*\sopen(?:="[^"]*")?[\s>]/)
	const snippet = await render(context, '', '<snippet name="detail" params="step"><pre data-step="1">{step.id}</pre></snippet>', `[{ id: 'call-1', title: 'Llamada', detail: true }, { id: 'call-2', title: 'Texto', detail: 'Plano' }]`)
	assert.match(snippet, /<pre data-step="1">call-1<\/pre>/)
	assert.doesNotMatch(snippet, /call-2<\/pre>/)
	assert.match(snippet, /Plano/)
})

test('a step with a destination has a link in its title, and a step that folds gets the link as a button beside it', { timeout: 30_000 }, async (context) => {
	const html = await render(context)
	const [, search] = itemsOf(html)
	const links = tagsOf(search, 'a')
	assert.equal(links.length, 1)
	assert.match(links[0], /\shref="https:\/\/example\.com\/docs"/)
	assert.match(links[0], /\srel="noopener noreferrer"/)
	assert.match(links[0], /\starget="_blank"/)
	assert.doesNotMatch(search, /<details|<button/)
	const folded = (await render(context, '', '', `[{ id: 'a', title: 'Llamada', detail: 'x', href: '/log' }, { id: 'b', title: 'Otra', detail: 'y', openable: true }]`)).split('<li')
	const [opener] = tagsOf(folded[1], 'a')
	assert.match(opener, /\shref="\/log"/)
	assert.match(opener, /\saria-label="Abrir Llamada"/)
	assert.match(folded[1], /<\/details><div[^>]*>\s*<a\b/, 'beside the details, not inside them')
	assert.doesNotMatch(folded[1].split('</summary>')[0], /<a\b/, 'nothing interactive in the summary')
	assert.match(folded[2], /<\/details><div[^>]*>\s*<button type="button" aria-label="Abrir Otra"/)
})

test('an openable step is a button in its title', { timeout: 30_000 }, async (context) => {
	const html = await render(context, '', '', `[{ id: 'a', title: 'Abrir resultado', status: 'done', openable: true }]`)
	assert.match(html, /<button type="button" class="ui-trace__link"[^>]*>\s*Abrir resultado\s*<\/button>/)
	assert.equal(styleOf(await sheet(), '.ui-trace__link')['text-decoration-line'], 'underline')
	assert.doesNotMatch(html, /<a\b/)
})

test('the region of status holds the summary of the process, and announce=false takes it out', { timeout: 30_000 }, async (context) => {
	assert.match(await render(context), /<p role="status" class="ui-trace__live ui-sr-only"[^>]*>En curso: Buscar en la web, paso 2 de 4<\/p>/)
	assert.match(await render(context, '', '', `[{ id: 'a', title: 'Uno', status: 'done' }, { id: 'b', title: 'Dos', status: 'done' }]`), /<p role="status" class="ui-trace__live ui-sr-only"[^>]*>Completados los 2 pasos<\/p>/)
	assert.match(await render(context, '', '', `[{ id: 'a', title: 'Uno', status: 'pending' }]`), /<p role="status" class="ui-trace__live ui-sr-only"[^>]*><\/p>/, 'it exists, empty, before anything runs')
	assert.doesNotMatch(await render(context, 'bind:announce="false"'), /role="status"/)
	assert.equal([...(await render(context)).matchAll(/role="status"/g)].length, 1, 'one region for the whole list, not one per step')
})

test('class and ui add to the parts, and the status paints the marker and the title', { timeout: 30_000 }, async (context) => {
	const html = await render(context, "class=\"mine\" bind:ui=\"{ list: 'my-list', marker: 'my-marker', line: 'my-line' }\"")
	assert.match(html, /^<div class="[^"]*\bui-trace\b[^"]* mine"/)
	assert.match(html, /<ol[^>]*class="[^"]*\bui-trace__list\b[^"]* my-list"/)
	assert.equal([...html.matchAll(/ my-marker"/g)].length, 4)
	assert.equal([...html.matchAll(/ my-line"/g)].length, 4)
	const rules = await sheet()
	assert.equal(styleOf(rules, '.ui-trace__marker').width, 'var(--ui-trace-marker-size)')
	assert.equal(styleOf(rules, '.ui-trace__marker:is(.ui-tone-primary, .ui-tone-success, .ui-tone-danger)').color, 'var(--ui-tone-11)')
})

test('the texts are in the messages, per language, and ui.defaults.trace is validated', () => {
	assert.equal(resolveUIMessages('es').trace.label, 'Pasos')
	assert.equal(resolveUIMessages('en').trace.done, 'Completed')
	assert.equal(resolveUIMessages('pt', { messages: { pt: { trace: { running: 'Em curso' } } } }).trace.running, 'Em curso')
	assert.equal(resolveUIMessages('pt', { messages: { pt: { trace: { running: 'Em curso' } } } }).trace.error, 'Error', 'what is missing falls back to Spanish')
	validateDefaults({ trace: { class: 'app-trace', ui: { marker: 'my-marker' } } })
	assert.throws(() => validateDefaults({ trace: { status: 'done' } }), /trace/)
})
