import assert from 'node:assert/strict'
import test from 'node:test'

import { hydrateGroup } from './helpers/group-render.mjs'
import { element } from './helpers/render-basic.mjs'
import { renderComponent } from './helpers/render-ssr.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

/** Lets the promises of a click and the effects they cause settle. */
const settle = () => new Promise((resolve) => setImmediate(resolve))

const page = (context, attributes = '') => renderComponent(context, 'CodeBlock', `<Component ${attributes} code="una línea muy larga" />`)

test('UICodeBlock wrap breaks the lines of its code without turning it into a log', async (context) => {
	const plain = element(await page(context), 'pre')
	assert.deepEqual(plain.classes, ['ui-code-block__code', 'ui-focus-ring', 'ui-focus-ring--inset'])
	const html = await page(context, 'wrap')
	const pre = element(html, 'pre')
	assert.ok(element(html, 'figure').classes.includes('ui-code-block--wrap'))
	const rules = await sheetRules('components/public/CodeBlock/style.css')
	assert.ok(underApp(rules))
	const wrapped = styleOf(rules, '.ui-code-block--wrap .ui-code-block__code')
	assert.deepEqual([wrapped['white-space'], wrapped['overflow-wrap']], ['pre-wrap', 'anywhere'])
	assert.equal(pre.attributes.role, undefined)
	assert.match(html, /<button/, 'the copy button stays')
})

test('UICodeBlock emits copy with the copied text, and copyError with the reason a copy failed', async (context) => {
	const events = []
	globalThis.__codeBlockEvent = (name, value) => events.push([name, value])
	const writes = []
	let refuse
	Object.defineProperty(globalThis.navigator, 'clipboard', {
		configurable: true,
		value: { writeText: async (text) => (refuse ? Promise.reject(refuse) : void writes.push(text)) },
	})
	context.after(() => {
		delete globalThis.__codeBlockEvent
		delete globalThis.navigator.clipboard
	})
	const { root } = await hydrateGroup(context, ['CodeBlock', 'Icon'], '<UICodeBlock code="pnpm add @meekojs/ui" on:copy="onCopy" on:copyError="onCopyError" />', {
		script: 'const onCopy = (value) => globalThis.__codeBlockEvent("copy", value)\nconst onCopyError = (error) => globalThis.__codeBlockEvent("copyError", error)',
	})
	const button = root.querySelector('button')

	button.click()
	await settle()
	refuse = new Error('denied')
	button.click()
	await settle()

	assert.deepEqual(writes, ['pnpm add @meekojs/ui'])
	assert.deepEqual(events, [
		['copy', 'pnpm add @meekojs/ui'],
		['copyError', refuse],
	])
})
