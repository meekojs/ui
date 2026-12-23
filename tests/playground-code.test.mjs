// The code that the playground copies: the one of every component compiles in an app that only installs the package.
// Reads dist/: run `bun run build` first.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { demoCode } from '../playground/app/utils/code.ts'
import { controlsOf, readState } from '../playground/app/utils/controls.ts'
import { presets } from '../playground/app/utils/presets.ts'
import { meekoRoot, viteRoot } from '../scripts/meeko-package.mjs'
import { createFixture } from '../scripts/test-support/fixture.ts'

const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const api = JSON.parse(await readFile(new URL('../api.json', import.meta.url), 'utf8'))

/** A prop that takes any text: `class` and the texts the demo writes. Others, such as `href`, only take their type. */
const takesQuotes = (control) => control.name === 'class' || (['description', 'label', 'placeholder', 'text', 'title'].includes(control.name) && typeof control.initial === 'string')

/** The combinations to copy: what the page opens with, the look a reader changes first and texts with quotes. */
const combinations = {
	Initial: () => new URLSearchParams(),
	Quoted: (controls) => new URLSearchParams(controls.flatMap((control) => (takesQuotes(control) ? [[control.key, `Di "hola" y 'adiós'`]] : []))),
	Styled: (controls) => new URLSearchParams(controls.flatMap((control) => (['variant', 'color', 'size'].includes(control.name) && control.options.length ? [[control.key, String(control.options.at(-1))]] : []))),
}

async function copiedComponents() {
	const files = {}
	for (const [name, component] of Object.entries(api.components)) {
		const demo = name.slice('UI'.length)
		const source = await readFile(new URL(`../playground/app/demos/${demo}.meeko`, import.meta.url), 'utf8')
		const controls = controlsOf({ ...component, name, demo }, presets[demo] ?? {})
		for (const [combination, params] of Object.entries(combinations)) {
			const { values, models } = readState(controls, params(controls))
			const code = demoCode(source, controls, values, models)
			// A file without a script is not a component for the framework.
			files[`app/components/${combination}${demo}.meeko`] = code.includes('<script') ? `${code}\n` : `<script lang="ts"></script>\n\n${code}\n`
		}
	}
	return files
}

test('the code that the playground copies passes meeko check, for every component', { timeout: 300_000 }, async (context) => {
	const { root } = await createFixture(context, fileURLToPath(new URL('../.meeko/', import.meta.url)), 'playground-code-', {
		files: {
			...(await copiedComponents()),
			'package.json': JSON.stringify({ name: 'ui-playground-code', private: true, type: 'module' }),
			'meeko.config.mjs': "export default { modules: ['@meekojs/ui', '@meekojs/ui/editor'], theme: true }\n",
			'app/pages/index.meeko': '<template><main /></template>\n',
		},
		links: { '@meekojs/meeko': meekoRoot, '@meekojs/ui': packageRoot, vite: viteRoot },
	})

	const result = await promisify(execFile)(process.execPath, [join(meekoRoot, 'dist/cli.js'), 'check', root], { cwd: root, maxBuffer: 16 * 1024 * 1024 }).then(
		() => '',
		(error) => `${error.stdout}${error.stderr}`,
	)

	assert.equal(result, '')
})
