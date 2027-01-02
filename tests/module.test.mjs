import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

import { messagesConfig, tokenStyles, validateOptions } from '../dist/module/options.js'
import * as runtime from '../dist/runtime.js'
import { importMeeko, meekoCli } from '../scripts/meeko-package.mjs'
import { install, root, uiSheet } from './helpers.mjs'

const { discoverAutoImports, discoverComponents } = await importMeeko('autoimports/registry.js')
const { components: publicComponents } = JSON.parse(await readFile(new URL('../api.json', import.meta.url), 'utf8'))

/** An app that has the package installed. */
async function createApp(context) {
	const parent = resolve('.meeko/tests')
	await mkdir(parent, { recursive: true })
	const app = await mkdtemp(join(parent, 'app-'))
	context.after(() => rm(app, { recursive: true, force: true }))
	await mkdir(join(app, 'app/pages'), { recursive: true })
	await mkdir(join(app, 'node_modules/@meekojs'), { recursive: true })
	await symlink(root, join(app, 'node_modules/@meekojs/ui'), 'junction')
	await symlink(resolve('node_modules/@meekojs/meeko'), join(app, 'node_modules/@meekojs/meeko'), 'junction')
	await writeFile(join(app, 'package.json'), JSON.stringify({ name: 'app', type: 'module' }))
	await writeFile(join(app, 'meeko.config.mjs'), "export default { modules: ['@meekojs/ui'] }")
	return app
}

test('an app gets the public components and composables, and none of their parts', async (context) => {
	const app = await createApp(context)

	const components = (await discoverComponents(app)).map(({ name }) => name).filter((name) => name.startsWith('UI'))
	const composables = (await discoverAutoImports(app)).filter(({ file }) => file === '@meekojs/ui/runtime').map(({ name }) => name)

	assert.deepEqual(components.toSorted(), Object.keys(publicComponents).toSorted())
	assert.equal(composables.length, 12)
	for (const name of composables) assert.equal(typeof runtime[name], 'function', name)
})

test('a piece imported by its name has its types', async (context) => {
	const app = await createApp(context)
	const check = async (size) => {
		const file = join(app, 'app', `${size}.meeko`)
		await writeFile(file, `<script lang="ts">\n\timport * as Original from '@meekojs/ui/components/UIButton.meeko'\n</script>\n\n<template><Original size="${size}">Save</Original></template>\n`)
		const { stdout } = spawnSync(process.execPath, [meekoCli, 'check', file, '--json'], { cwd: app, encoding: 'utf8', windowsHide: true })
		return JSON.parse(stdout).map(({ code }) => code)
	}

	assert.deepEqual(await check('sm'), [])
	assert.deepEqual(await check('huge'), ['TS2322'])
})

test('an option that cannot be used is an error that says what to do', () => {
	const cases = [
		[{ unknown: true }, /unknown option unknown/],
		[{ base: false }, /base no longer exists since 5\.0/],
		[{ defaults: { button: { size: 'sm' } } }, /defaults no longer exists since 5\.0/],
		[{ tokens: { page: 'slate' } }, /unknown token page: since 5\.0 it is a CSS variable/],
		[{ tokens: { primary: 'red; color: blue' } }, /invalid CSS value for tokens\.primary/],
		[{ locale: 'not a language' }, /locale must be a language tag/],
		[{ messages: { en: { nothing: 'x' } } }, /unknown message messages\.en\.nothing/],
		[{ messages: { en: { theme: { label: ' ' } } } }, /messages\.en\.theme\.label must be a non-empty string/],
		[{ messages: { EN: {}, en: {} } }, /locale en is repeated/],
	]
	for (const [options, message] of cases) assert.throws(() => validateOptions(options), message)
	assert.doesNotThrow(() => validateOptions({ locale: 'en', messages: { en: { theme: { label: 'Theme' } } }, tokens: { font: 'Inter, sans-serif', fontMono: 'Menlo', primary: 'oklch(60% 0.2 260)' } }))
})

test('each token sets its variable at the end of the sheet, which the bundler may name by another path', () => {
	assert.equal(tokenStyles(), '')
	assert.equal(tokenStyles({ font: 'Inter', primary: '#3d63dd' }), '\n:root {\n\t--font-sans: Inter;\n\t--color-primary: #3d63dd;\n}\n')

	const { transform } = install({ tokens: { primary: '#3d63dd' } }).vite.find(({ name }) => name === 'meeko-ui:tokens')

	assert.match(transform.handler('/* ui */', `${uiSheet.replaceAll('\\', '/')}?direct`).code, /^\/\* ui \*\/\n[\s\S]*--color-primary: #3d63dd;/)
	assert.equal(transform.handler('/* app */', join(root, 'ui.css')), undefined)
})

test('the texts go to the browser only when the app gives some', () => {
	assert.deepEqual(install().plugins, [])

	const { plugins } = install({ locale: 'en' })

	assert.equal(plugins.length, 1)
	assert.deepEqual(plugins[0].options, messagesConfig({ locale: 'en' }))
	assert.match(plugins[0].src.pathname, /\/dist\/app\/plugins\/messages\.js$/)
})

test('the flags are served with a path that is not of the app, and an old one is shown while it is asked for again', async () => {
	const { contents, options } = install().publicFiles.get('_meeko-ui/flags/bo.svg')

	assert.match(String(await contents()), /<svg/)
	assert.match(options.headers['Cache-Control'], /stale-while-revalidate/)
})

test('the icons of an app are optional', async () => {
	const { load, resolveId } = install().vite.find(({ name }) => name === 'meeko-ui:app')
	const id = resolveId('virtual:meeko-ui-icons')

	assert.equal(await load.call({ resolve: async () => null }, id), 'export const icons = {}')
	assert.match(await load.call({ resolve: async () => ({}) }, id), /from 'virtual:meeko-icon'/)
	assert.equal(resolveId('virtual:meeko-ui-components'), join(root, '.meeko/generated/components.ts').replaceAll('\\', '/'))
})

test('in development, a published package uses its compiled files', async (context) => {
	const parent = resolve('.meeko/tests')
	await mkdir(parent, { recursive: true })
	const published = await mkdtemp(join(parent, 'published-'))
	context.after(() => rm(published, { recursive: true, force: true }))
	const { files } = JSON.parse(await readFile('package.json', 'utf8'))
	for (const entry of ['package.json', ...files]) await cp(entry, join(published, entry), { recursive: true })
	const { default: module } = await import(pathToFileURL(join(published, 'dist/index.js')).href)

	const { components } = install({}, { dev: true, module, rootDir: published })

	assert.deepEqual(components, [{ directory: join(published, 'dist/app/components'), exclude: ['internal/**'], generateTypesInDev: false }])
})

test('a sheet that imports Tailwind with nothing to compile it is said once', () => {
	const importing = "@import 'tailwindcss';"
	const cases = [
		[[], importing, 1],
		[[], '@import url("tailwindcss/utilities.css");', 1],
		[[], "/* @import 'tailwindcss'; */", 0],
		[[], "@import './mine.css';", 0],
		[[{ name: '@tailwindcss/vite:scan' }], importing, 0],
	]
	for (const [plugins, sheet, expected] of cases) {
		const { vite, warnings } = install()
		const plugin = vite.find(({ name }) => name === 'meeko-ui:tailwind')

		plugin.configResolved({ plugins })
		plugin.transform(sheet, '/app/styles/main.css?direct')
		plugin.transform(sheet, '/app/styles/main.css')

		assert.equal(warnings.length, expected, sheet)
	}
})

test('an app that compiles Tailwind 3 with PostCSS is not told that nothing does', async (context) => {
	const rootDir = await createApp(context)
	await mkdir(join(rootDir, 'node_modules/tailwindcss'))
	await writeFile(join(rootDir, 'node_modules/tailwindcss/package.json'), JSON.stringify({ name: 'tailwindcss', version: '3.4.0' }))
	await writeFile(join(rootDir, 'node_modules/tailwindcss/base.css'), '')
	const { vite, warnings } = install({}, { rootDir })
	const plugin = vite.find(({ name }) => name === 'meeko-ui:tailwind')

	plugin.configResolved({ plugins: [] })
	plugin.transform("@import 'tailwindcss/base';", '/app/styles/main.css')

	assert.deepEqual(warnings, [])
})
