import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { validateOptions } from '../dist/module/options.js'
import { install, uiSheet } from './helpers.mjs'

const openSans = '@fontsource-variable/open-sans'
const lora = '@fontsource/lora'

const fontUrls = (css) => [...css.matchAll(/url\('\/([^']+)'\)/g)].map(([, path]) => path)

test('only the font of the interface is preloaded', () => {
	const geist = /^\/_meeko-ui\/fonts\/geist-sans-latin-wght-[0-9a-f]{8}\.woff2$/
	const cases = [
		['Geist by default', {}, geist],
		['Geist named by the app', { tokens: { font: "'Geist Variable', sans-serif" } }, geist],
		['another monospaced font', { tokens: { fontMono: 'Menlo, monospace' } }, geist],
		['another font', { tokens: { font: 'Inter, sans-serif' } }],
		['a variable font of Fontsource', { fonts: { sans: openSans } }, /^\/_meeko-ui\/fonts\/open-sans-[\d.]+\/open-sans-latin-wght-normal\.woff2$/],
		['a static font of Fontsource', { fonts: { sans: lora } }, /^\/_meeko-ui\/fonts\/lora-[\d.]+\/lora-latin-400-normal\.woff2$/],
		['Fontsource only for the code', { fonts: { mono: lora } }, geist],
	]
	for (const [name, options, expected] of cases) {
		const hrefs = install(options).preloads.map(({ href }) => href)
		assert.equal(hrefs.length, expected ? 1 : 0, name)
		if (expected) assert.match(hrefs[0], expected, name)
	}
})

test('Geist is declared and copied only if the app uses it', () => {
	const sheet = readFileSync(uiSheet, 'utf8')
	const cases = [
		['by default', {}, true],
		['named by the app', { tokens: { font: "'Geist Variable', sans-serif" } }, true],
		['only for the code', { tokens: { font: 'Inter, sans-serif', fontMono: 'Geist, monospace' } }, true],
		['with another font only for the code', { fonts: { mono: lora } }, true],
		['with another font', { tokens: { font: 'Inter, sans-serif' } }, false],
		['with another one of Fontsource', { fonts: { sans: openSans } }, false],
	]
	for (const [name, options, expected] of cases) {
		const { publicFiles, sheetOf } = install(options)
		assert.equal(sheetOf(sheet).includes('./fonts.css'), expected, name)
		assert.equal([...publicFiles.keys()].filter((path) => path.includes('/geist-')).length, expected ? 6 : 0, name)
		assert.ok(sheetOf(sheet).includes('./reset.css'), name)
	}
})

test('the preload has the key that a page uses to put its own font in its place', () => {
	for (const options of [{}, { fonts: { sans: openSans } }]) {
		assert.deepEqual(
			install(options).preloads.map(({ key }) => key),
			['meeko-ui-font'],
		)
	}
})

test('ui.fonts declares the fonts of Fontsource and sets the variable of each role', () => {
	const { css } = install({ fonts: { mono: lora, sans: openSans } })
	assert.match(css, /--font-sans: 'Open Sans Variable', system-ui, sans-serif;/)
	assert.match(css, /--font-mono: 'Lora'/)
	assert.doesNotMatch(css, /font-display: swap/, 'a text that is already painted never changes its font')
	const faces = [...css.matchAll(/@font-face \{[^}]*\}/g)].map(([face]) => face)
	const weights = (family, style) => new Set(faces.filter((face) => face.includes(`font-family: '${family}'`) && face.includes(`font-style: ${style}`)).map((face) => face.match(/font-weight: ([^;]+);/)[1]))
	assert.deepEqual([...weights('Open Sans Variable', 'normal')], ['300 800'])
	assert.deepEqual([...weights('Open Sans Variable', 'italic')], ['300 800'])
	assert.deepEqual([...weights('Lora', 'normal')], ['400', '500', '600', '700'], 'the weights that the pieces use')
	assert.deepEqual([...weights('Lora', 'italic')], ['400'])
})

test('every file that ui.fonts declares is served by the app, with CORS and cached for a year', async () => {
	const { css, publicFiles } = install({ fonts: { mono: lora, sans: openSans } })
	const paths = fontUrls(css)
	assert.ok(paths.length > 0)
	assert.equal(css.match(/url\(/g).length, paths.length, 'no URL is left relative to the package')
	for (const path of paths) {
		const { contents, options } = publicFiles.get(path) ?? assert.fail(`${path} is not served`)
		assert.deepEqual(options, { headers: { 'Access-Control-Allow-Origin': '*' }, immutable: true })
		assert.equal(Buffer.from(await contents()).toString('latin1', 0, 4), 'wOF2', path)
	}
})

test('a font with two roles is declared and served once', () => {
	const { css } = install({ fonts: { mono: openSans, sans: openSans } })
	const paths = fontUrls(css)
	assert.equal(new Set(paths).size, paths.length)
	assert.match(css, /--font-mono: 'Open Sans Variable'/)
})

test('a font that cannot be used is an error that says what to do', () => {
	const cases = [
		[{ fonts: 'open-sans' }, /ui: fonts must be an object/],
		[{ fonts: { serif: lora } }, /ui: unknown font fonts\.serif; use "sans" or "mono"/],
		[{ fonts: { sans: 'Open Sans' } }, /ui: fonts\.sans must be a package of Fontsource/],
		[{ fonts: { sans: '@fontsource/../../secret' } }, /ui: fonts\.sans must be a package of Fontsource/],
		[{ fonts: { sans: openSans }, tokens: { font: 'Inter' } }, /ui: fonts\.sans and tokens\.font/],
		[{ fonts: { mono: lora }, tokens: { fontMono: 'Menlo' } }, /ui: fonts\.mono and tokens\.fontMono/],
	]
	for (const [options, message] of cases) assert.throws(() => validateOptions(options), message)
	assert.throws(() => install({ fonts: { mono: '@fontsource/not-installed' } }), /ui: fonts\.mono: @fontsource\/not-installed is not installed in the app/)
})
