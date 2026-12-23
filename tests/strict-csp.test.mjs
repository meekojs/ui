import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'

import { toastHost } from '../dist/app/components/Toast/theme.js'

const components = new URL('../src/app/components/', import.meta.url)

async function* files(directory) {
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory)
		if (entry.isDirectory()) yield* files(url)
		else if (entry.name.endsWith('.meeko')) yield url
	}
}

// A static `style="..."` attribute is blocked by a strict CSP (`style-src-attr`) on every load: the
// toast host of <UIApp> had one, and its three values are classes in `toastHost`.
test('no component writes a static style attribute', async () => {
	const offenders = []
	for await (const url of files(components)) {
		const source = await readFile(url, 'utf8')
		if (/(^|[\s"'])style\s*=\s*["']/m.test(source.replace(/bind:style\s*=/g, ''))) offenders.push(url.pathname.split('/components/')[1])
	}
	assert.deepEqual(offenders, [])
})

test('the toast host of <UIApp> takes its reset from classes', () => {
	const host = toastHost.split(' ')
	for (const reset of ['m-0', '[border:0]', 'bg-transparent']) assert.ok(host.includes(reset), `${reset} falta en toastHost`)
	for (const side of ['ps-', 'pe-', 'pt-', 'pb-'])
		assert.ok(
			host.some((name) => name.startsWith(side)),
			`toastHost no fija el relleno ${side}`,
		)
})
