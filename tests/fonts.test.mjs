import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import ui from '../dist/index.js'
import { validateOptions } from '../dist/module/options.js'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const uiSheet = fileURLToPath(new URL('../src/app/styles/ui.css', import.meta.url))
const openSans = '@fontsource-variable/open-sans'
const lora = '@fontsource/lora'

/** Installs the module in an app whose node_modules has the Fontsource packages, the ones of this repository. */
function install(options) {
	const publicFiles = new Map(),
		preloads = [],
		vite = []
	ui.setup(options, {
		rootDir,
		addComponentsDir() {},
		addStylesheet() {},
		addAutoImports() {},
		addPlugin() {},
		addVitePlugin: (plugin) => vite.push(plugin),
		addPublicFile(path, contents, fileOptions) {
			assert.ok(!publicFiles.has(path), `${path} is registered once`)
			publicFiles.set(path, { contents, options: fileOptions })
		},
		addHead: ({ link }) => preloads.push(...link),
		addClassProvider() {},
	})
	const css = vite.find(({ name }) => name === 'meeko-ui:tokens')?.transform.handler('', uiSheet)?.code ?? ''
	return { css, preloads, publicFiles }
}

const fontUrls = (css) => [...css.matchAll(/url\('\/([^']+)'\)/g)].map(([, path]) => path)

test('only the font of the interface is preloaded', () => {
	const geist = /^\/_meeko-ui\/fonts\/geist-sans-latin-wght-[0-9a-f]{8}\.woff2$/
	const cases = [
		['Geist by default', {}, geist],
		['Geist named by the app', { tokens: { font: "'Geist Variable', sans-serif" } }, geist],
		['another monospaced font', { tokens: { fontMono: 'Menlo, monospace' } }, geist],
		['another font', { tokens: { font: 'Inter, sans-serif' } }],
		['Geist Mono as the interface font', { tokens: { font: "'Geist Mono Variable', monospace" } }],
		['a variable font of Fontsource', { fonts: { sans: openSans } }, /^\/_meeko-ui\/fonts\/open-sans-[\d.]+\/open-sans-latin-wght-normal\.woff2$/],
		['a static font of Fontsource', { fonts: { sans: lora } }, /^\/_meeko-ui\/fonts\/lora-[\d.]+\/lora-latin-400-normal\.woff2$/],
		['Fontsource only for the titles', { fonts: { display: lora } }, geist],
	]
	for (const [name, options, expected] of cases) {
		const hrefs = install(options).preloads.map(({ href }) => href)
		assert.equal(hrefs.length, expected ? 1 : 0, name)
		if (expected) assert.match(hrefs[0], expected, name)
	}
})

test('ui.fonts declares the fonts of Fontsource and sets the token of each role', () => {
	const { css } = install({ fonts: { sans: openSans, display: lora } })
	assert.match(css, /--ui-font-sans: 'Open Sans Variable', system-ui, sans-serif;/)
	assert.match(css, /--ui-font-display: 'Lora', serif;/)
	assert.doesNotMatch(css, /--ui-font-mono:/, 'a role without a font keeps the one of UI')
	const faces = [...css.matchAll(/@font-face \{[^}]*\}/g)].map(([face]) => face)
	const weights = (family, style) => new Set(faces.filter((face) => face.includes(`font-family: '${family}'`) && face.includes(`font-style: ${style}`)).map((face) => face.match(/font-weight: ([^;]+);/)[1]))
	assert.deepEqual([...weights('Open Sans Variable', 'normal')], ['300 800'])
	assert.deepEqual([...weights('Open Sans Variable', 'italic')], ['300 800'])
	assert.deepEqual([...weights('Lora', 'normal')], ['400', '500', '600', '700'], 'the weights of --ui-font-weight-*')
	assert.deepEqual([...weights('Lora', 'italic')], ['400'])
})

test('every file that ui.fonts declares is served by the app, with CORS and cached for a year', async () => {
	const { css, publicFiles } = install({ fonts: { sans: openSans, display: lora } })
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
	const { css } = install({ fonts: { sans: openSans, display: openSans } })
	const paths = fontUrls(css)
	assert.equal(new Set(paths).size, paths.length)
	assert.match(css, /--ui-font-display: 'Open Sans Variable'/)
})

test('a font that cannot be used is an error that says what to do', () => {
	const cases = [
		[{ fonts: 'open-sans' }, /ui: fonts must be an object/],
		[{ fonts: { serif: lora } }, /ui: unknown font fonts\.serif; use "sans", "mono" or "display"/],
		[{ fonts: { sans: 'Open Sans' } }, /ui: fonts\.sans must be a package of Fontsource/],
		[{ fonts: { sans: '@fontsource/../../secret' } }, /ui: fonts\.sans must be a package of Fontsource/],
		[{ fonts: { sans: openSans }, tokens: { font: 'Inter' } }, /ui: fonts\.sans and tokens\.font/],
		[{ fonts: { mono: lora }, tokens: { fontMono: 'Menlo' } }, /ui: fonts\.mono and tokens\.fontMono/],
	]
	for (const [options, message] of cases) assert.throws(() => validateOptions(options), message)
	assert.throws(() => install({ fonts: { mono: '@fontsource/not-installed' } }), /ui: fonts\.mono: @fontsource\/not-installed is not installed in the app/)
})
