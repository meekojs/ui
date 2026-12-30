import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

import ui from '../dist/index.js'

export const root = fileURLToPath(new URL('../', import.meta.url))

export const uiSheet = fileURLToPath(new URL('../src/app/styles/ui.css', import.meta.url))

/** What the module asks of an app whose `node_modules` are those of this repository. */
export function install(options = {}, { dev = false, module = ui, rootDir = root } = {}) {
	const asked = { autoImports: [], components: [], plugins: [], preloads: [], publicFiles: new Map(), sheets: [], vite: [], warnings: [] }
	module.setup(options, {
		dev,
		rootDir,
		addAutoImports: (entries) => asked.autoImports.push(...entries),
		addComponentsDir: (directory, settings) => asked.components.push({ directory: fileURLToPath(directory), ...settings }),
		addHead: ({ link }) => asked.preloads.push(...link),
		addPlugin: (plugin) => asked.plugins.push(plugin),
		addPublicFile(path, contents, settings) {
			assert.ok(!asked.publicFiles.has(path), `${path} is registered once`)
			asked.publicFiles.set(path, { contents, options: settings })
		},
		addStylesheet: (sheet) => asked.sheets.push(fileURLToPath(sheet)),
		addVitePlugin: (plugin) => asked.vite.push(plugin),
		warn: (message) => asked.warnings.push(message),
	})
	const tokens = asked.vite.find(({ name }) => name === 'meeko-ui:tokens')
	const sheetOf = (code) => tokens?.transform.handler(code, uiSheet)?.code ?? code
	return { ...asked, css: sheetOf(''), sheetOf }
}
