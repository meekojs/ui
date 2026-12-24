import { createRoot, provide } from '@meekojs/meeko'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, symlink, unlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import configPlugin from '../dist/app/plugins/config.js'
import { uiDefaults } from '../dist/app/utils/defaults.js'
import { normalizeDefaults } from '../dist/defaults.js'
import ui from '../dist/index.js'
import { tokenStyles, validateOptions } from '../dist/options.js'
import { guardTailwind, importsTailwind, tailwindPlugins } from '../dist/styles.js'
import { tsc } from '../scripts/meeko-package.mjs'

test('UI validates finite token and default options and keeps CSS values within declarations', () => {
	assert.doesNotThrow(() => validateOptions({ tokens: { primary: 'var(--pill)', font: 'Inter, sans-serif', fontMono: 'ui-monospace, monospace' }, defaults: { link: { radius: 'full', variant: 'outline', color: 'neutral' } } }))
	for (const options of [{ unknown: true }, { tokens: { colour: 'red' } }, { tokens: { primary: 'red; color: blue' } }, { defaults: { button: { size: 'huge' } } }, { defaults: { button: { variant: 'primary' } } }, { defaults: { button: { shape: 'pill' } } }, { defaults: { card: { shape: 'pill' } } }]) {
		assert.throws(() => validateOptions(options), /ui:/)
	}
	assert.equal(tokenStyles(undefined), '')
	assert.match(tokenStyles({ font: 'Inter, sans-serif', fontMono: 'JetBrains Mono, monospace' }), /--ui-font-sans: Inter, sans-serif;\n {2}--ui-font-mono: JetBrains Mono, monospace;/)
	assert.match(tokenStyles({ primary: 'var(--pill)' }), /:root, :root\[data-theme\], \[data-theme\] \{/)
	assert.match(tokenStyles({ primary: 'var(--pill)' }), /--ui-color-primary: var\(--pill\);/)
	assert.match(tokenStyles({ primary: 'var(--pill)', primaryHover: 'var(--pill-hover)' }), /--ui-color-primary-9: var\(--pill\);\n[^]*--ui-color-primary-10: var\(--pill-hover\);/, 'a solid button paints steps 9 and 10 of the scale')
	for (const name of ['control', 'field']) assert.match(tokenStyles({ surface: 'var(--panel)' }), new RegExp(`--ui-color-${name}: var\\(--panel\\);`), `an option that predates the ${name} also paints it`)
	for (const removed of ['accent', 'accentHover', 'onAccent']) assert.throws(() => validateOptions({ tokens: { [removed]: 'red' } }), /ui: unknown token/, 'the options of the removed aliases are gone')
	assert.doesNotThrow(() => validateOptions({ base: false }))
	assert.throws(() => validateOptions({ base: 'no' }), /ui: base must be a boolean/)
})

test('ui.defaults accepts class and ui for every component, and the variants of a few, with clear errors', () => {
	assert.doesNotThrow(() =>
		validateOptions({
			defaults: {
				card: { padding: 'sm', density: 'compact', variant: 'soft', color: 'primary', radius: 'xl', elevation: 'md', actionsWrap: 'auto', ui: { header: 'my-card-header' } },
				linkCard: { variant: 'glass', color: 'info', radius: 'sm', elevation: 'none', ui: { title: 'my-link-card-title' } },
				table: { density: 'compact', class: 'my-table', ui: { base: 'my-scroll', cell: 'my-cell' } },
				stat: { ui: { value: 'my-stat-value' } },
				alert: { class: 'my-alert', ui: { title: 'my-alert-title' } },
				descriptionList: { ui: { label: 'my-label' } },
				button: { variant: 'ghost', color: 'neutral', size: 'xl', radius: 'none', class: 'my-button' },
				link: { radius: 'full' },
				toast: { ui: { base: 'my-toast' } },
				tooltip: { class: 'my-tooltip' },
				markdownEditor: { ui: { bar: 'my-bar' } },
				modal: { class: undefined },
			},
		}),
	)
	const errors = [
		[{ cards: {} }, /ui: unknown defaults component cards; use one of accordion, accountSwitcher, alert, aspectRatio, attachment, attachmentGroup, avatar, badge,/],
		[{ Card: {} }, /unknown defaults component Card/],
		[{ card: 'soft' }, /ui: defaults\.card must be an object/],
		[{ card: { ui: { head: 'x' } } }, /ui: unknown slot head in defaults\.card\.ui; its slots are base, header, title, description, actions, body, footer/],
		[{ card: { ui: 'x' } }, /ui: defaults\.card\.ui must be an object/],
		[{ card: { padding: 'xl' } }, /ui: invalid defaults\.card\.padding; use one of none, sm, md, lg/],
		[{ card: { density: 'dense' } }, /ui: invalid defaults\.card\.density; use one of compact, normal, comfortable/],
		[{ card: { shape: 'pill' } }, /ui: unknown option defaults\.card\.shape; card accepts class, ui, density, variant, color, radius, elevation, padding, actionsWrap/],
		[{ card: { variant: 'elevated' } }, /ui: invalid defaults\.card\.variant; use one of surface, outline, soft, subtle, solid, glass, plain/],
		[{ card: { variant: 'ghost' } }, /ui: invalid defaults\.card\.variant;/],
		[{ card: { color: 'crimson' } }, /ui: invalid defaults\.card\.color; use one of primary, secondary, neutral, success, info, warning, danger/],
		[{ card: { elevation: 'huge' } }, /ui: invalid defaults\.card\.elevation; use one of none, xs, sm, md, lg, xl, 2xl/],
		[{ card: { appearance: { variant: 'surface' } } }, /ui: unknown option defaults\.card\.appearance/],
		[{ linkCard: { padding: 'sm' } }, /ui: unknown option defaults\.linkCard\.padding; linkCard accepts class, ui, variant, color, radius, elevation/],
		[{ card: { actionsWrap: 'wrap' } }, /ui: invalid defaults\.card\.actionsWrap; use one of inline, below, auto/],
		[{ table: { layout: 'grid' } }, /ui: unknown option defaults\.table\.layout; table accepts class, ui, density/],
		[{ alert: { tone: 'danger' } }, /unknown option defaults\.alert\.tone/],
		[{ button: { ui: { base: 'x' } } }, /unknown option defaults\.button\.ui; button accepts class, variant, color, size, radius/],
		[{ button: { tone: 'danger' } }, /unknown option defaults\.button\.tone; button accepts class, variant, color, size, radius/],
		[{ button: { variant: 'secondary' } }, /invalid defaults\.button\.variant; use one of solid, soft, outline, ghost, surface, subtle, link/],
		[{ link: { color: 'crimson' } }, /invalid defaults\.link\.color; use one of primary, secondary, neutral, success, info, warning, danger/],
		[{ toast: { class: 'x' } }, /unknown option defaults\.toast\.class; toast accepts ui/],
		[{ stat: { class: '' } }, /ui: defaults\.stat\.class must be a non-empty string of classes/],
		[{ stat: { class: ['a'] } }, /defaults\.stat\.class must be a non-empty string/],
		[{ stat: { ui: { value: 3 } } }, /ui: defaults\.stat\.ui\.value must be a non-empty string/],
	]
	for (const [defaults, message] of errors) assert.throws(() => validateOptions({ defaults }), message)
})

test('only the validated plain values of ui.defaults reach the client', () => {
	const settings = Object.assign(Object.create({ inherited: 'no' }), { class: 'mine', ui: { header: 'h', body: undefined } })
	const options = { defaults: { card: settings, stat: { ui: { value: undefined } }, table: { class: undefined } } }
	validateOptions(options)
	const normalized = normalizeDefaults(options.defaults)
	assert.deepEqual(normalized, { card: { class: 'mine', ui: { header: 'h' } } })
	assert.equal(Object.getPrototypeOf(normalized.card), Object.prototype)
	assert.equal(JSON.stringify(normalized), '{"card":{"class":"mine","ui":{"header":"h"}}}')
	const plugins = []
	ui.setup({ defaults: { stat: { class: undefined } } }, { rootDir: '/consumer', addComponentsDir() {}, addStylesheet() {}, addAutoImports() {}, addPlugin: (plugin) => plugins.push(plugin), addVitePlugin() {}, addPublicFile() {}, addHead() {} })
	assert.ok(!plugins.some((plugin) => /plugins\/config\.js$/.test(String(plugin.src))), 'defaults with nothing left install no plugin')
})

test('the module registers its sheets in order, the base unless asked not to, and serves the fonts from a path of its own, preloading only Geist', async () => {
	const load = (options) => {
		const stylesheets = [],
			publicFiles = [],
			heads = []
		ui.setup(options, {
			rootDir: '/consumer',
			addComponentsDir() {},
			addStylesheet: (file) => stylesheets.push(String(file)),
			addAutoImports() {},
			addPlugin() {},
			addVitePlugin() {},
			addPublicFile: (path, contents, options) => publicFiles.push({ path, contents, options }),
			addHead: (head) => heads.push(head),
		})
		return { stylesheets, publicFiles, heads }
	}
	const { stylesheets, publicFiles, heads } = load({})
	const names = (urls) => urls.map((url) => url.match(/src\/app\/styles\/([\w-]+\.css)$/)?.[1])
	assert.deepEqual(names(stylesheets), ['reset.css', 'base.css', 'ui.css', 'component-sheets.css'])
	// The first one declares the order of the layers, before the sheet of the app and its Tailwind.
	for (const name of ['reset.css', 'ui.css']) assert.match(await readFile(new URL(`../src/app/styles/${name}`, import.meta.url), 'utf8'), /^(?:\/\*[\s\S]*?\*\/\s*)*@import '\.\/layers\.css';/, name)
	assert.deepEqual(
		publicFiles.map(({ path }) => path),
		['geist-sans-variable-3626eba5', 'geist-sans-cyrillic-ext-wght-2317fa4b', 'geist-sans-cyrillic-wght-68944396', 'geist-sans-vietnamese-wght-8fa40e5d', 'geist-sans-latin-ext-wght-824f485b', 'geist-sans-latin-wght-19f9c925', 'geist-mono-variable-5d93ee62', 'geist-mono-cyrillic-ext-wght-cd880099', 'geist-mono-cyrillic-wght-4866787f', 'geist-mono-symbols2-wght-5bb66d83', 'geist-mono-vietnamese-wght-d39b6088', 'geist-mono-latin-ext-wght-1a189eb9', 'geist-mono-latin-wght-684ad5b5'].map((name) => `_meeko-ui/fonts/${name}.woff2`),
	)
	for (const { options } of publicFiles) assert.equal(options.immutable, true, 'its name has the hash of its content, so it is cached for a year')
	// Only the Latin subset of Geist is on the critical path: the rest loads when a page shows its characters.
	assert.deepEqual(
		heads.flatMap((head) => head.link.map(({ href }) => href)),
		['/_meeko-ui/fonts/geist-sans-latin-wght-19f9c925.woff2'],
	)
	assert.equal(heads[0].link[0].crossorigin, 'anonymous', 'a font preload without it is fetched twice')
	// The stylesheet, the preload and the served files name the same URLs: the ones with the hash of the content.
	const sheet = await readFile(new URL('../src/app/styles/fonts.css', import.meta.url), 'utf8')
	for (const { path } of publicFiles) assert.ok(sheet.includes(`url('/${path}')`), `fonts.css references /${path}`)
	assert.deepEqual(names(load({ base: false }).stylesheets), ['reset.css', 'ui.css', 'component-sheets.css'])
})

test('the module serves the real font files', async () => {
	const contents = []
	ui.setup(
		{},
		{
			rootDir: '/consumer',
			addComponentsDir() {},
			addStylesheet() {},
			addAutoImports() {},
			addPlugin() {},
			addVitePlugin() {},
			addPublicFile: (_, value) => contents.push(value),
			addHead() {},
		},
	)
	for (const read of contents) assert.equal(Buffer.from((await read()).subarray(0, 4)).toString('latin1'), 'wOF2')
})

test('ui.tokens.page sets the page neutral per theme', () => {
	const css = tokenStyles({ page: { light: { surface: '#f8fafc', text: '#0f172a' }, dark: { surface: '#0f172a' } } })
	assert.match(css, /:root, \[data-theme='light'\] \{\n {2}--ui-color-surface-1: #f8fafc;\n {2}--ui-color-surface-12: #0f172a;\n\}/)
	assert.match(css, /:root\[data-theme='dark'\], \[data-theme='dark'\] \{\n {2}--ui-color-surface-1: #0f172a;\n\}/)
	assert.equal(tokenStyles({ page: {} }), '')
	assert.doesNotThrow(() => validateOptions({ tokens: { page: { dark: { text: 'var(--x)' } } } }))
	for (const page of [{ sepia: {} }, { light: { color: 'red' } }, { light: { surface: 'red; x: y' } }, { light: 'red' }, 'red']) {
		assert.throws(() => validateOptions({ tokens: { page } }), TypeError)
	}
})

test('configured UI installs only a static defaults plugin and puts its tokens at the end of ui.css', () => {
	const plugins = [],
		vite = []
	ui.setup(
		{ tokens: { primary: 'var(--pill)' }, defaults: { link: { radius: 'full' } } },
		{
			rootDir: '/consumer',
			addComponentsDir() {},
			addStylesheet() {},
			addAutoImports() {},
			addPlugin(plugin) {
				plugins.push(plugin)
			},
			addVitePlugin(plugin) {
				vite.push(plugin)
			},
			addPublicFile() {},
			addHead() {},
		},
	)
	assert.equal(plugins.length, 5)
	assert.deepEqual(plugins[0].options, { link: { radius: 'full' } })
	assert.match(String(plugins[0].src), /app\/plugins\/config\.js$/)
	const tokens = vite.find((plugin) => plugin.name === 'meeko-ui:tokens')
	// Before Tailwind inlines the imports, whichever instance of @tailwindcss/vite compiles the sheet.
	assert.equal(tokens.enforce, 'pre')
	assert.equal(tokens.transform.order, 'pre')
	const transform = (code, id) => tokens.transform.handler(code, id)
	const uiSheet = fileURLToPath(new URL('../src/app/styles/ui.css', import.meta.url))
	// Only the sheet of UI: the one of the app, registered after it, stays as it is and wins.
	for (const id of ['/consumer/app/styles/main.css', '/consumer/app/styles/ui.css', uiSheet.replace(/ui\.css$/, 'base.css'), '/consumer/app/components/Card.meeko?meeko&type=script']) assert.equal(transform("@import '@meekojs/ui';", id), undefined, id)
	const { code } = transform("@import './layers.css';\n", `${uiSheet}?direct`)
	assert.match(code, /^@import '\.\/layers\.css';\n+:root, :root\[data-theme\], \[data-theme\] \{\n {2}--ui-color-primary: var\(--pill\);/)
})

// A short Windows name, such as RUNNER~1, is another path of the same file too, and it only exists on some disks.
test('ui.tokens reach ui.css when the bundler names it by another path of the same file', async (context) => {
	const link = join(tmpdir(), `meeko-ui-styles-${process.pid}`)
	await symlink(fileURLToPath(new URL('../src/app/styles', import.meta.url)), link, 'junction')
	context.after(() => unlink(link))
	const vite = []
	const ignore = () => {}
	ui.setup({ tokens: { primary: 'var(--pill)' } }, { rootDir: '/consumer', addComponentsDir: ignore, addStylesheet: ignore, addAutoImports: ignore, addPlugin: ignore, addPublicFile: ignore, addHead: ignore, addVitePlugin: (plugin) => vite.push(plugin) })
	const tokens = vite.find(({ name }) => name === 'meeko-ui:tokens')
	assert.match(tokens.transform.handler('', join(link, 'ui.css'))?.code ?? '', /--ui-color-primary: var\(--pill\);/)
})

test('the sheet of an app that imports Tailwind, or the bridge, needs its Vite plugin', () => {
	const cases = {
		"@import 'tailwindcss';": true,
		"@import '@meekojs/ui';": true,
		'@import "@meekojs/ui/tailwind.css";': true,
		"@layer theme, base;\n@import 'tailwindcss/theme.css' layer(theme);": false,
		"@import '@meekojs/ui/hues';": false,
		"/* @import 'tailwindcss'; */\n.app { color: red; }": false,
	}
	for (const [css, expected] of Object.entries(cases)) assert.equal(importsTailwind(css), expected, css)
})

test('UI registers @tailwindcss/vite once, lazily, and no precompiled sheet', async () => {
	const vite = [],
		stylesheets = [],
		warnings = []
	const context = (dev, rootDir) => ({ rootDir, dev, addComponentsDir() {}, addStylesheet: (file) => stylesheets.push(String(file)), addAutoImports() {}, addPlugin() {}, addVitePlugin: (plugin) => vite.push(plugin), addPublicFile() {}, addHead() {}, warn: (message) => warnings.push(message) })
	await ui.setup({}, context(false, '/consumer'))
	assert.ok(!stylesheets.some((file) => /main\.css$/.test(file)), 'the app compiles the entry of UI')
	const pending = vite.filter((plugin) => typeof plugin.then === 'function')
	assert.equal(pending.length, 1, 'one entry of plugins for Tailwind')
	assert.ok(!vite.some((plugin) => typeof plugin.name === 'string' && plugin.name.startsWith('@tailwindcss/')), 'nothing of Tailwind is loaded during setup')
	const plugins = await pending[0]
	assert.deepEqual(
		plugins.map((plugin) => plugin.name),
		['@tailwindcss/vite:scan', '@tailwindcss/vite:generate:serve', '@tailwindcss/vite:generate:build'],
	)
	assert.notEqual((await pending[0])[0], plugins[0], 'each configuration of Vite gets its own instances')
	assert.deepEqual(warnings, [])
})

test('UI declares Tailwind as the class provider of the editor, also on a Meeko without class providers', async () => {
	const providers = []
	const context = { rootDir: '/consumer', addComponentsDir() {}, addStylesheet() {}, addAutoImports() {}, addPlugin() {}, addVitePlugin() {}, addPublicFile() {}, addHead() {} }
	await ui.setup({}, { ...context, addClassProvider: (provider) => providers.push(provider) })
	assert.deepEqual(providers, [{ name: 'Tailwind CSS', vscode: ['bradlc.vscode-tailwindcss'], languages: ['tailwindcss'] }])
	// Meeko 1.8 to 1.11, which UI supports, has no addClassProvider.
	await assert.doesNotReject(async () => ui.setup({}, context))
})

test('the plugins of Tailwind step aside when the configuration of Vite already has another instance', () => {
	const calls = []
	const original = [
		{ name: '@tailwindcss/vite:scan', enforce: 'pre', configResolved: (config) => calls.push(config) },
		{ name: '@tailwindcss/vite:generate:serve', apply: 'serve', enforce: 'pre', transform: { filter: { id: /\.css$/ }, handler: () => 'compiled' } },
	]
	const plugins = guardTailwind(original)
	assert.deepEqual(
		plugins.map(({ name, enforce, apply }) => ({ name, enforce, apply })),
		original.map(({ name, enforce, apply }) => ({ name, enforce, apply })),
	)
	assert.equal(plugins[1].transform.filter, original[1].transform.filter)
	const alone = { plugins: [{ name: 'vite:css' }, ...plugins] }
	plugins[0].configResolved(alone)
	assert.deepEqual(calls, [alone])
	assert.equal(plugins[1].transform.handler('a {}', 'main.css'), 'compiled')
	const twice = { plugins: [{ name: '@tailwindcss/vite:scan' }, { name: '@tailwindcss/vite:generate:serve' }, ...plugins] }
	plugins[0].configResolved(twice)
	assert.deepEqual(calls, [alone], 'the other instance resolves its configuration')
	assert.equal(plugins[1].transform.handler('a {}', 'main.css'), undefined, 'and compiles the sheet alone')
})

/** A sheet on disk and the hook that compiles it in `meeko dev`, called with the text that Vite read. */
async function devSheet(context) {
	const root = await mkdtemp(join(tmpdir(), 'meeko-ui-saves-'))
	context.after(() => rm(root, { recursive: true, force: true }))
	const sheet = join(root, 'main.css')
	const plugins = await tailwindPlugins()
	await plugins[0].configResolved({ root, plugins, css: {}, build: {}, resolve: {}, createResolver: () => async () => undefined })
	const { handler } = plugins.find((plugin) => plugin.name.endsWith('generate:serve')).transform
	return { sheet, transform: (code) => handler.call({ environment: undefined, addWatchFile() {} }, code, `${sheet}?direct`) }
}
const spacedStyles = (width) => `@theme { --spacing: 1px; }\nbody { width: --spacing(${width}); }\n`

test('a save of the sheet that lands while Tailwind compiles the previous one is not lost', async (context) => {
	const { sheet, transform } = await devSheet(context)
	const save = async (width) => {
		await writeFile(sheet, spacedStyles(width))
		await utimes(sheet, width, width)
	}
	const compile = async (width) => (await transform(spacedStyles(width))).code
	await save(2)
	assert.match(await compile(2), /\* 2\)/)
	// Vite read the save of 3, and the one of 4 reached the disk before Tailwind looked at the date of the file.
	await save(4)
	assert.match(await compile(3), /\* 3\)/)
	assert.match(await compile(4), /\* 4\)/)
})

for (const { name, saved, expected } of [
	{ name: 'compiles the text that follows', saved: spacedStyles(2), expected: /\* 2\)/ },
	{ name: 'serves the text that follows without Tailwind', saved: '.mark { color: red; }\n', expected: /^\.mark \{ color: red; \}\n$/ },
])
	test(`a sheet read empty, between the truncation and the write of a save, ${name}`, async (context) => {
		const { sheet, transform } = await devSheet(context)
		await writeFile(sheet, '')
		const compiled = transform('')
		await writeFile(sheet, saved)
		assert.match((await compiled).code, expected)
	})

test('a sheet that stays empty is served empty', async (context) => {
	const { sheet, transform } = await devSheet(context)
	await writeFile(sheet, '')
	assert.ok(!(await transform('')))
})

test('ui.merge no longer exists, and its error says why', () => {
	assert.throws(() => validateOptions({ merge: { textSizes: ['body'] } }), /ui: merge no longer exists since 3\.0: the classes of a component are not merged; remove the option/)
})

test('UI defaults remain isolated between providers and fall back outside a configured application', () => {
	assert.deepEqual(
		createRoot((dispose) => {
			const result = uiDefaults()
			dispose()
			return result
		}),
		{},
	)
	for (const radius of ['full', 'md']) {
		const values = new Map()
		configPlugin.setup({ provide: (key, value) => values.set(key, value) }, { link: { radius } })
		createRoot((dispose) => {
			for (const [key, value] of values) provide(key, value)
			assert.equal(uiDefaults().link.radius, radius)
			dispose()
		})
	}
})

test('UI module configuration and action variants have checked public types', () => {
	execFileSync(process.execPath, [tsc, '--ignoreConfig', '--noEmit', '--strict', '--skipLibCheck', '--module', 'nodenext', '--target', 'es2022', fileURLToPath(new URL('./types/ui-options.ts', import.meta.url))], { stdio: 'pipe' })
})
