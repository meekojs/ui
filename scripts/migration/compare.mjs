// Migration to plain CSS (design/css-puro.md): compares the look of the components of this checkout with those of `main`.
// It opens the stage of each component in two playgrounds, gives both the same props and compares the computed style and
// the size of every element and of its pseudo-elements.
//
//   node scripts/migration/compare.mjs <Component…> --head <url> [--base <url>] [--cases <text>] [--limit <n>] [--list]
//
//   --head    the playground with the changes: `meeko dev playground` or a build.
//   --base    the reference, a build of `main`; http://localhost:4190 by default.
//   --cases   only the cases whose name contains the text.
//   --inject  CSS added to the head side, to prove that the comparison sees a change.
//   --limit   groups of differences printed for each component; 25 by default.
//
// Cases: each value of each control, variant × color, each open model, in light and dark; the default one also in
// mobile and tablet, right to left, with forced colors and with motion; and hover, focus and press forced on everything
// that takes them, for each variant.
/* global document, getComputedStyle, requestAnimationFrame, window -- used inside the functions that run in the browser */
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'

import { launchChromium } from '../../tests/helpers/browser.mjs'

const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		base: { type: 'string', default: 'http://localhost:4190' },
		head: { type: 'string', default: 'http://localhost:4180' },
		cases: { type: 'string' },
		limit: { type: 'string', default: '25' },
		list: { type: 'boolean', default: false },
		inject: { type: 'string' },
	},
})

const api = JSON.parse(await readFile(new URL('../../api.json', import.meta.url), 'utf8'))
const names = positionals.length ? positionals.map((name) => name.replace(/^UI/, '')) : Object.keys(api.components).map((name) => name.slice(2))
const unknown = names.filter((name) => !api.components[`UI${name}`])
if (unknown.length) throw new Error(`Unknown components: ${unknown.join(', ')}`)

const slugOf = (name) =>
	name
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()

/** The cases of a component: the query of its stage and how the page is while it is measured. */
function casesOf(name) {
	const { props, models } = api.components[`UI${name}`]
	const members = [...models.map((member) => ({ ...member, key: `m.${member.name.replace(/^model:/, '')}` })), ...props.map((member) => ({ ...member, key: member.name }))]
	const cases = []
	const add = (label, query, options = {}) => cases.push({ label, query, ...options })
	const themes = (label, query, options) => {
		add(`${label} · light`, { ...query, _theme: 'light' }, options)
		add(`${label} · dark`, { ...query, _theme: 'dark' }, options)
	}
	themes('default', {})
	for (const member of members) {
		if (member.control === 'boolean') for (const value of ['1', '0']) themes(`${member.key}=${value}`, { [member.key]: value })
		if (member.control === 'select') for (const value of member.options ?? []) themes(`${member.key}=${value}`, { [member.key]: typeof value === 'boolean' ? (value ? '1' : '0') : String(value) })
	}
	const optionsOf = (key) => members.find((member) => member.key === key && member.control === 'select')?.options ?? []
	const variants = optionsOf('variant')
	const colors = optionsOf('color')
	for (const variant of variants) for (const color of colors) themes(`variant=${variant} color=${color}`, { variant, color })
	for (const size of optionsOf('size')) for (const variant of variants) add(`size=${size} variant=${variant}`, { size, variant, _theme: 'light' })
	const opened = members.some((member) => member.key === 'm.open') ? { 'm.open': '1' } : {}
	for (const [label, query] of Object.entries({ default: {}, ...(opened['m.open'] ? { open: opened } : {}) })) {
		add(`${label} · 375px`, { ...query, _theme: 'light' }, { width: 375 })
		add(`${label} · 768px`, { ...query, _theme: 'light' }, { width: 768 })
		add(`${label} · rtl`, { ...query, _theme: 'light', _dir: 'rtl' })
		add(`${label} · forced-colors`, { ...query, _theme: 'light' }, { forcedColors: 'active' })
		add(`${label} · motion`, { ...query, _theme: 'light' }, { reducedMotion: 'no-preference' })
	}
	const stateQueries = variants.length ? variants.flatMap((variant) => (colors.length ? ['primary', 'neutral'].filter((color) => colors.includes(color)).map((color) => ({ variant, color })) : [{ variant }])) : [{}]
	for (const query of [...stateQueries, ...(opened['m.open'] ? [opened] : [])])
		for (const state of ['hover', 'focus', 'active']) {
			const label = Object.entries(query)
				.map(([key, value]) => `${key}=${value}`)
				.join(' ')
			add(`:${state} ${label}`.trim(), { ...query, _theme: 'light' }, { state })
			if (state !== 'active') add(`:${state} ${label} · dark`, { ...query, _theme: 'dark' }, { state })
		}
	return cases.filter(({ label }) => !flags.cases || label.includes(flags.cases))
}

const pseudoStates = { hover: ['hover'], focus: ['focus', 'focus-visible', 'focus-within'], active: ['hover', 'active'] }

/** Runs in the page: what each element looks like, as `{ tag, name, size, styles }`, with the repeated styles once. */
function capture() {
	const skipped = /^(-|width$|height$|inline-size$|block-size$|perspective-origin$|transform-origin$|min-inline|max-inline|min-block|max-block|border-block|border-inline|inset-|margin-block|margin-inline|padding-block|padding-inline|overflow-block|overflow-inline|border-start|border-end|row-rule|text-emphasis|-webkit-)/
	/** Tailwind composes a shadow of five layers, most of them empty. */
	const visibleShadow = (shadow) =>
		shadow
			.split(/, (?=rgb|okl|color|#)/)
			.filter((layer) => !/(?:^rgba\(0, 0, 0, 0\)|\/ 0\)) /.test(layer) && !/ 0px 0px 0px 0px(?: inset)?$/.test(layer))
			.join(', ') || 'none'
	const table = new Map()
	const list = []
	const read = (element, pseudo) => {
		const style = getComputedStyle(element, pseudo)
		const value = (name) => style.getPropertyValue(name)
		const entries = {}
		for (const property of style) if (!skipped.test(property)) entries[property] = property === 'box-shadow' ? visibleShadow(value(property)) : value(property)
		// What is not painted: the color of a border without width, of an outline without style…
		for (const side of ['top', 'right', 'bottom', 'left'])
			if (value(`border-${side}-width`) === '0px') {
				delete entries[`border-${side}-color`]
				delete entries[`border-${side}-style`]
			}
		if (value('outline-style') === 'none') for (const name of ['outline-color', 'outline-width', 'outline-offset']) delete entries[name]
		// The build shortens `0% 0%` to `0 0`.
		if (value('background-image') === 'none') for (const name of ['background-position', 'background-position-x', 'background-position-y', 'background-size', 'background-repeat', 'background-origin', 'background-clip', 'background-attachment']) delete entries[name]
		if (value('text-decoration-line') === 'none') for (const name of ['text-decoration-color', 'text-decoration-style', 'text-decoration-thickness', 'text-underline-offset']) delete entries[name]
		if (value('column-rule-style') === 'none') for (const name of ['column-rule-color', 'column-rule-width']) delete entries[name]
		if (value('list-style-type') === 'none' || value('display') !== 'list-item') for (const name of ['list-style-type', 'list-style-position', 'list-style-image']) delete entries[name]
		if (value('animation-name') === 'none') for (const name of Object.keys(entries)) if (name.startsWith('animation-')) delete entries[name]
		if (value('transition-property') === 'none' || value('transition-duration') === '0s') for (const name of Object.keys(entries)) if (name.startsWith('transition-')) delete entries[name]
		const text = JSON.stringify(entries)
		if (!table.has(text)) table.set(text, table.size)
		return table.get(text)
	}
	for (const element of document.body.querySelectorAll('*')) {
		if (['SCRIPT', 'STYLE', 'TEMPLATE', 'MEEKO-DEVTOOLS'].includes(element.tagName)) continue
		const box = element.getBoundingClientRect()
		const size = [box.x, box.y, box.width, box.height].map((number) => Math.round(number * 10) / 10)
		const classes = [...element.classList].filter((name) => /^(ui-|meeko-ui-)/.test(name))
		const name = `${element.tagName.toLowerCase()}${classes.length ? `.${classes[0]}` : (element.getAttribute('role') ?? '') && `[role=${element.getAttribute('role')}]`}`
		const parts = { '': read(element) }
		for (const pseudo of ['::before', '::after']) if (getComputedStyle(element, pseudo).content !== 'none') parts[pseudo] = read(element, pseudo)
		if (element.matches('input, textarea') && element.placeholder) parts['::placeholder'] = read(element, '::placeholder')
		if (element.matches('input[type=file]')) parts['::file-selector-button'] = read(element, '::file-selector-button')
		if (getComputedStyle(element).display === 'list-item') parts['::marker'] = read(element, '::marker')
		if (element.matches('dialog:modal, :popover-open')) parts['::backdrop'] = read(element, '::backdrop')
		list.push({ tag: element.tagName, name, size, parts })
	}
	return { list, table: [...table.keys()] }
}

const searchOf = (query) => {
	const text = new URLSearchParams(query).toString()
	return text ? `?${text}` : ''
}

/** The stage of a component in one of the playgrounds, which repaints with each case without loading the page again. */
async function openStage(browser, origin, name, css) {
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', locale: 'es-ES', timezoneId: 'UTC' })
	const page = await context.newPage()
	const cdp = await context.newCDPSession(page)
	let demoOpen = false
	let last = {}
	const load = async (query) => {
		await page.goto(`${origin}/stage/${slugOf(name)}${searchOf(query)}`, { waitUntil: 'load', timeout: 60_000 })
		await page.locator('[data-stage][data-ready]').waitFor({ timeout: 30_000 })
		if (css) await page.addStyleTag({ content: css })
		await page.evaluate(() => document.fonts.ready.then(() => {}))
		demoOpen = false
	}
	const settle = () =>
		page.evaluate(async () => {
			const frame = () => new Promise((done) => requestAnimationFrame(done))
			for (let count = 0; count < 3; count++) await frame()
			for (const animation of document.getAnimations()) {
				// One driven by the scroll is where its box says.
				if (animation.timeline !== document.timeline) continue
				try {
					animation.finish()
				} catch {
					animation.currentTime = 0
					animation.pause()
				}
			}
			await frame()
		})
	/** Opens what the demo keeps closed: a menu, a dialog, a card on hover. */
	const openDemo = async () => {
		if (demoOpen) return
		demoOpen = true
		const context = page.locator('[data-demo-context]')
		if (await context.count()) return context.first().click({ button: 'right' })
		const hover = page.locator('[data-demo-hover]')
		if (await hover.count()) return hover.first().hover()
		const opener = page.locator('[data-demo-open]')
		if (!(await opener.count())) return
		const button = (await opener.first().evaluate((element) => element.tagName)) === 'BUTTON' ? opener.first() : opener.first().locator('button').first()
		await button.click({ timeout: 5000 }).catch(() => {})
	}
	await load({})
	return {
		async measure({ query, width = 1280, forcedColors = 'none', reducedMotion = 'reduce', state }) {
			// A model that was open stays as the user left it: a case that changes it starts from a fresh page.
			const models = (search) => JSON.stringify(Object.entries(search).filter(([key]) => key.startsWith('m.')))
			await page.setViewportSize({ width, height: 900 })
			await page.emulateMedia({ forcedColors, reducedMotion })
			if (models(query) !== models(last)) await load(query)
			else await page.evaluate((search) => window.postMessage({ type: 'playground:state', search }, window.location.origin), searchOf(query))
			last = query
			await settle()
			await openDemo()
			await settle()
			if (!state) return page.evaluate(capture)
			const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
			await cdp.send('CSS.enable')
			const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-stage] :is(a, button, input, select, textarea, summary, label, li, tr, td, [tabindex], [role]), dialog :is(a, button, input, select, textarea, summary, label, li), [popover] :is(a, button, input, li, [role])' })
			await Promise.all(nodeIds.map((nodeId) => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: pseudoStates[state] })))
			await settle()
			const result = await page.evaluate(capture)
			await Promise.all(nodeIds.map((nodeId) => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] }).catch(() => {})))
			await cdp.send('CSS.disable')
			return result
		},
		close: () => context.close(),
	}
}

/** The differences of a case, as `[element, text]`. */
function differences(before, after) {
	const tags = (side) => side.list.map((element) => element.tag).join(' ')
	if (tags(before) !== tags(after)) {
		const index = before.list.findIndex((element, position) => element.tag !== after.list[position]?.tag)
		return [['DOM', `other elements: ${before.list.length} -> ${after.list.length}, the first at #${index}: ${before.list[index]?.name} -> ${after.list[index]?.name}`]]
	}
	const parse = (side) => side.table.map((text) => JSON.parse(text))
	const [first, second] = [parse(before), parse(after)]
	const result = []
	before.list.forEach((element, position) => {
		const other = after.list[position]
		for (const part of new Set([...Object.keys(element.parts), ...Object.keys(other.parts)])) {
			const label = `#${position} ${other.name}${part}`
			const [old, now] = [first[element.parts[part]], second[other.parts[part]]]
			if (!old || !now) {
				result.push([label, old ? 'the pseudo-element is gone' : 'the pseudo-element is new'])
				continue
			}
			const changed = [...new Set([...Object.keys(old), ...Object.keys(now)])].filter((name) => old[name] !== now[name])
			if (changed.length) result.push([label, changed.map((name) => `${name}: ${String(old[name]).slice(0, 90)} -> ${String(now[name]).slice(0, 90)}`).join('\n      ')])
		}
		const moved = element.size.some((number, index) => Math.abs(number - other.size[index]) > 0.6)
		if (moved) result.push([`#${position} ${other.name}`, `box: ${element.size.join(' ')} -> ${other.size.join(' ')}`])
	})
	return result
}

async function compare(browser, name) {
	const cases = casesOf(name)
	if (flags.list) return { name, report: cases.map(({ label }) => label).join('\n'), failed: 0 }
	// Two walks of half the cases each, at once.
	const groups = new Map()
	const failed = new Set()
	let elements = 0
	const walk = async (part) => {
		const [base, head] = await Promise.all([openStage(browser, flags.base, name), openStage(browser, flags.head, name, flags.inject)])
		try {
			for (const item of part) {
				const [before, after] = await Promise.all([base.measure(item), head.measure(item)])
				elements += before.list.length
				for (const [element, text] of differences(before, after)) {
					failed.add(item.label)
					// The boxes follow from the rest: one of each element is enough.
					const key = `${element}\n      ${text.startsWith('box:') ? 'box' : text}`
					if (!groups.has(key)) groups.set(key, { element, text, cases: [] })
					groups.get(key).cases.push(item.label)
				}
			}
		} finally {
			await Promise.all([base.close(), head.close()])
		}
	}
	const middle = Math.ceil(cases.length / 2)
	await Promise.all([cases.slice(0, middle), cases.slice(middle)].filter((part) => part.length).map(walk))
	const styles = [...groups.values()].filter(({ text }) => !text.startsWith('box:')).sort((a, b) => b.cases.length - a.cases.length)
	const boxes = [...groups.values()].filter(({ text }) => text.startsWith('box:')).sort((a, b) => b.cases.length - a.cases.length)
	// A moved box without a changed style is worth reading only when there is nothing else.
	const shown = (styles.length ? styles : boxes).slice(0, Number(flags.limit))
	const lines = shown.map(({ element, text, cases: seen }) => `  ${element}  (${seen.length} cases: ${seen.slice(0, 3).join(' | ')}${seen.length > 3 ? ' …' : ''})\n      ${text}`)
	return { name, failed: failed.size, report: `${name}: ${cases.length} cases, ${elements} elements, ${failed.size} cases differ${styles.length + boxes.length > shown.length ? ` (${shown.length} of ${styles.length} groups of styles, ${boxes.length} of boxes)` : ''}\n${lines.join('\n')}` }
}

const browser = await launchChromium()
let different = 0
const queue = [...names]
await Promise.all(
	Array.from({ length: Math.min(6, queue.length) }, async () => {
		for (let name = queue.shift(); name; name = queue.shift()) {
			const { report, failed } = await compare(browser, name).catch((error) => ({ report: `${name}: ERROR ${error.message}`, failed: 1 }))
			if (failed) different++
			console.log(report.trimEnd())
		}
	}),
)
await browser.close()
console.log(`\n${names.length - different} of ${names.length} components are the same`)
process.exitCode = different && !flags.list ? 1 : 0
