import assert from 'node:assert/strict'
import { existsSync, globSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename } from 'node:path'
import test from 'node:test'

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))

// A virtual module exists only inside a Meeko build: a public entry that imports one statically
// breaks any tool that loads the package in plain Node, such as the tests of an app. A stylesheet is for the `@import` of a CSS file and a piece for a Meeko build, not for Node, and the manifest is data.
const data = (name) => /\.(?:css|json|meeko)$/.test(name) || manifest.exports[name] === null
for (const entry of Object.keys(manifest.exports).filter((name) => !data(name))) {
	test(`${manifest.name}${entry.slice(1)} loads in plain Node`, async () => {
		const specifier = manifest.name + entry.slice(1)
		assert.equal(typeof (await import(specifier)), 'object')
	})
}

// A standalone build carries no `node_modules`: what a project reads of the package has to go through its bundler.
test(`${manifest.name}/catalog.json has a line per piece`, async () => {
	const { default: catalog } = await import(`${manifest.name}/catalog.json`, { with: { type: 'json' } })

	assert.equal(catalog.version, manifest.version)
	assert.ok(catalog.pieces.some(({ id }) => id === 'UIButton'))
})

test('withViewTransition is the one of Meeko', async () => {
	const [runtime, meeko] = await Promise.all([import(`${manifest.name}/runtime`), import('@meekojs/meeko')])

	assert.equal(runtime.withViewTransition, meeko.withViewTransition)
})

test('each piece is imported by its name, and its parts are not', () => {
	const pieces = globSync('src/app/components/*.meeko', { cwd: new URL('../', import.meta.url) }).map((file) => basename(file))
	const piecesUrl = new URL('../dist/app/components/', import.meta.url).href

	assert.deepEqual(
		pieces.map((piece) => import.meta.resolve(`${manifest.name}/components/${piece}`)),
		pieces.map((piece) => piecesUrl + piece),
	)
	assert.throws(() => createRequire(import.meta.url).resolve(`${manifest.name}/components/internal/Icon.meeko`))
})

// Before `exports` had the pieces, README.md told an app to point an alias at this folder.
test('each piece is published in dist/app/components, with its declaration', () => {
	const root = new URL('../', import.meta.url)
	const pieces = globSync('src/app/components/*.meeko', { cwd: root }).map((file) => basename(file, '.meeko'))

	const missing = pieces.flatMap((piece) => [`${piece}.meeko`, `${piece}.d.meeko.ts`]).filter((file) => !existsSync(new URL(`dist/app/components/${file}`, root)))

	assert.ok(pieces.length > 70)
	assert.ok(manifest.files.includes('dist/'))
	assert.deepEqual(missing, [])
})

// A package with components on top of UI may be registered before it, and a layer takes the position of its first
// mention: with this sheet first in its own, the order is the one of UI in any order of `modules`.
test(`${manifest.name}/styles/layers.css is the sheet that orders the layers of UI`, async () => {
	const sheet = createRequire(import.meta.url).resolve(`${manifest.name}/styles/layers.css`)
	const published = new URL('../src/app/styles/layers.css', import.meta.url)
	assert.equal(await readFile(sheet, 'utf8'), await readFile(published, 'utf8'))
})
