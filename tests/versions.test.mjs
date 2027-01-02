import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import ui from '../dist/index.js'

const root = fileURLToPath(new URL('../', import.meta.url))

// `@meekojs/ui` never shipped a 0.x.
test('no public declaration says it arrived in a 0.x version that never shipped', () => {
	const stale = readdirSync(join(root, 'src'), { recursive: true })
		.map((file) => join(root, 'src', String(file)))
		.filter((file) => /\.(?:ts|meeko)$/.test(file))
		.filter((file) => /@since 0\./.test(readFileSync(file, 'utf8')))
	assert.deepEqual(stale, [])
})

// npm reads it in the manifest, `meeko` when it loads the module, and a person in the documents.
test('the minimum of Meeko is the same wherever it is said', () => {
	const { peerDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
	const range = peerDependencies['@meekojs/meeko']
	const minimum = /^>=(\d+\.\d+) /.exec(range)?.[1]

	assert.equal(ui.meta.compatibility.meeko, range)
	assert.ok(readFileSync(join(root, 'README.md'), 'utf8').includes(`\`@meekojs/meeko\` \`${range}\``))
	assert.ok(readFileSync(join(root, 'MIGRATION.md'), 'utf8').includes(`\`@meekojs/meeko\` ${minimum} o posterior`))
})

for (const file of ['README.md', 'DESIGN.md', 'CHANGELOG.md']) {
	test(`${file} does not name UI 0.2`, () => {
		assert.doesNotMatch(readFileSync(join(root, file), 'utf8'), /\bUI 0\.2\b/)
	})
}
