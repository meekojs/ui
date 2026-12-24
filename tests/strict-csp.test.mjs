import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'

import { sheetRules, styleOf } from './helpers/ui-sheets.mjs'

const components = new URL('../src/app/components/', import.meta.url)

async function* files(directory) {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory)
		if (entry.isDirectory()) yield* files(url)
		else if (entry.name.endsWith('.meeko')) yield url
	}
}

// A static `style="..."` attribute is blocked by a strict CSP (`style-src-attr`) on every load: the
// toast host of <UIApp> had one, and its three values are in `App/style.css`.
test('no component writes a static style attribute', async () => {
	const offenders = []
	for await (const url of files(components)) {
		const source = await readFile(url, 'utf8')
		if (/(^|[\s"'])style\s*=\s*["']/m.test(source.replace(/bind:style\s*=/g, ''))) offenders.push(url.pathname.split('/components/')[1])
	}
	assert.deepEqual(offenders, [])
})

test('the toast host of <UIApp> takes its reset from its sheet', async () => {
	const source = await readFile(new URL('public/App/Index.meeko', components), 'utf8')
	assert.match(source, /class="ui-app__toast-host /)
	const host = styleOf(await sheetRules('components/public/App/style.css'), '.ui-app__toast-host')
	assert.deepEqual([host.margin, host.border, host['background-color']], ['0', '0', 'transparent'])
	for (const side of ['padding-block', 'padding-inline']) assert.ok(host[side], `${side} falta en el host`)
})
