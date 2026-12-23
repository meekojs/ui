import type { ClassProvider, MeekoModuleContext } from '@meekojs/meeko/framework'

import { defineMeekoModule } from '@meekojs/meeko/framework'
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { UIOptions } from './options'

import { indexComponentNames } from './component-names'
import { normalizeDefaults } from './defaults'
import { messagesConfig, tokenStyles, validateOptions } from './options'
import { detectThemeNames, importsEntry, insertRules, mergedNames, sheetPath, tailwindPlugins } from './styles'
import { type ModuleGraph, unusedSources, type UsedFiles, usedFiles, usedSheets } from './used-styles'

declare module '@meekojs/meeko/framework' {
	interface MeekoConfig {
		readonly ui?: UIOptions
	}
}

/** Tailwind CSS and its editor extension, Tailwind CSS IntelliSense, which names the language of its stylesheets `tailwindcss`. */
const tailwindClassProvider: ClassProvider = { name: 'Tailwind CSS', vscode: ['bradlc.vscode-tailwindcss'], languages: ['tailwindcss'] }

/**
 * The fonts that `fonts.css` declares. The first 8 hex digits of the SHA-256 of each file are in its name, and
 * `fonts.css` names it too: a new font is a new URL. Only the Latin subset of the interface font is preloaded; the rest loads when a page uses it.
 */
const fonts = [
	{ file: 'geist-sans-variable-3626eba5.woff2', preload: false },
	{ file: 'geist-sans-cyrillic-ext-wght-2317fa4b.woff2', preload: false },
	{ file: 'geist-sans-cyrillic-wght-68944396.woff2', preload: false },
	{ file: 'geist-sans-vietnamese-wght-8fa40e5d.woff2', preload: false },
	{ file: 'geist-sans-latin-ext-wght-824f485b.woff2', preload: false },
	{ file: 'geist-sans-latin-wght-19f9c925.woff2', preload: true },
	{ file: 'geist-mono-variable-5d93ee62.woff2', preload: false },
	{ file: 'geist-mono-cyrillic-ext-wght-cd880099.woff2', preload: false },
	{ file: 'geist-mono-cyrillic-wght-4866787f.woff2', preload: false },
	{ file: 'geist-mono-symbols2-wght-5bb66d83.woff2', preload: false },
	{ file: 'geist-mono-vietnamese-wght-d39b6088.woff2', preload: false },
	{ file: 'geist-mono-latin-ext-wght-1a189eb9.woff2', preload: false },
	{ file: 'geist-mono-latin-wght-684ad5b5.woff2', preload: false },
] as const
/** A path of its own: a module's public file that collides with an app's `public/` breaks `meeko build`. */
const fontPath = (file: string) => `_meeko-ui/fonts/${file}`

export default defineMeekoModule<UIOptions>({
	meta: {
		name: '@meekojs/ui',
		configKey: 'ui',
		compatibility: {
			meeko: '>=2 <3',
		},
	},
	defaults: {},
	setup(options, meeko) {
		validateOptions(options)

		const source = new URL('../src/', import.meta.url)
		const useSource = meeko.dev && existsSync(new URL('app/components', source))
		const app = new URL('app/', useSource ? source : import.meta.url)
		const plugin = (name: string) => new URL(`plugins/${name}.${useSource ? 'ts' : 'js'}`, app)

		if (useSource) {
			meeko.addVitePlugin({
				name: 'meeko-ui:source-runtime',
				config: () => ({
					resolve: {
						alias: [{ find: /^@meekojs\/ui\/runtime$/, replacement: fileURLToPath(new URL('runtime.ts', source)) }],
					},
				}),
			})
		}
		// Meeko keeps module packages out of the optimizer, so Vite would find the recipes' runtime only on the
		// first visit, optimize it then and reload the page in the middle of it.
		if (meeko.dev)
			meeko.addVitePlugin({
				name: 'meeko-ui:optimize-deps',
				config: () => ({ optimizeDeps: { include: ['@meekojs/ui > tailwind-variants/config'] } }),
			})

		const componentsDir = new URL('components', app)
		meeko.addComponentsDir(componentsDir, {
			prefix: 'UI',
			exclude: ['**/internal/**'],
			rename: indexComponentNames(componentsDir, 'UI'),
			generateTypesInDev: useSource,
		})

		// Plain CSS, registered before the sheet of the app: the first one declares the order of the layers (layers.css), so
		// the utilities of the app win over the components even if its sheet starts with Tailwind.
		const styles = (name: string) => new URL(`../src/app/styles/${name}`, import.meta.url)
		const stylesheets = ['reset.css', ...(options.base === false ? [] : ['base.css']), 'ui.css', 'component-sheets.css']
		for (const name of stylesheets) meeko.addStylesheet(styles(name))
		const isStylesheet = (file: string, name: string) => sheetPath(file) === sheetPath(fileURLToPath(styles(name)))
		// The recipes that remain are classes of Tailwind: they need the entry `@import '@meekojs/ui'` in the app's sheet.
		const appStyles = join(meeko.rootDir, 'app', 'styles', 'main.css')
		// The sheet may import UI through a local sheet of its own (`@import './ui.css'`), which is followed too.
		if (meeko.dev && !importsEntry(existsSync(appStyles) ? readFileSync(appStyles, 'utf8') : undefined, appStyles)) meeko.warn("app/styles/main.css no importa @meekojs/ui: los componentes no tendrán estilos. Empiece la hoja con @import 'tailwindcss'; @import '@meekojs/ui';")
		// With CORS: fonts always load with it, and a document with an opaque origin, such as a sandboxed preview, is another origin.
		// Immutable: the hash in its name changes with its content, so the browser keeps it for a year. Meeko before 1.13 ignores the option.
		for (const { file } of fonts) meeko.addPublicFile(fontPath(file), () => readFile(new URL(`../src/app/styles/fonts/${file}`, import.meta.url)), { headers: { 'Access-Control-Allow-Origin': '*' }, immutable: true })
		meeko.addHead({ link: fonts.filter(({ preload }) => preload).map(({ file }) => ({ rel: 'preload', href: `/${fontPath(file)}`, as: 'font', type: 'font/woff2', crossorigin: 'anonymous' })) })
		const customTokens = tokenStyles(options.tokens)
		// After the tokens of UI, and before the sheet of the app, whose rules win over both.
		if (customTokens)
			meeko.addVitePlugin({
				name: 'meeko-ui:tokens',
				enforce: 'pre',
				transform: {
					order: 'pre',
					handler(code: string, id: string) {
						if (isStylesheet(id.replace(/[?#].*$/, ''), 'ui.css')) return { code: `${code}\n${customTokens}`, map: null }
					},
				},
			})
		const components = join(meeko.rootDir, '.meeko', 'generated', 'components.ts')
		// component-sheets.css has the sheet of every component, and `main.css` offers Tailwind every recipe. The browser
		// build knows which ones the app reaches and takes the rest out; `meeko dev` keeps them all, so a new component does
		// not recompile the sheet.
		let entries: readonly string[] = []
		let used: Promise<UsedFiles | undefined> | undefined
		if (!meeko.dev)
			meeko.addVitePlugin({
				name: 'meeko-ui:used-styles',
				enforce: 'pre',
				configResolved(config: { readonly root: string; readonly build: { readonly ssr: unknown; readonly rollupOptions: { readonly input?: string | readonly string[] | Readonly<Record<string, string>> } } }) {
					const { input = [] } = config.build.rollupOptions
					used = undefined
					entries = config.build.ssr ? [] : (typeof input === 'string' ? [input] : Object.values(input)).map((entry) => resolve(config.root, entry))
				},
				transform: {
					order: 'pre',
					async handler(this: ModuleGraph, code: string, id: string) {
						const file = id.replace(/[?#].*$/, '')
						if (!entries.length || !file.endsWith('.css')) return
						const isIndex = isStylesheet(file, 'component-sheets.css')
						if (!isIndex && !importsEntry(code, file)) return
						const packageFolders = [fileURLToPath(source), fileURLToPath(new URL('.', import.meta.url))]
						used ??= usedFiles(this, { root: meeko.rootDir, entries, registry: components, packageFolders, warn: (message) => meeko.warn(message) })
						const files = await used
						if (!files) return
						return { code: isIndex ? usedSheets(code, files) : (insertRules(code, unusedSources(files, packageFolders), file) ?? code), map: null }
					},
				},
			})
		// Each recipe compiles its Tailwind Merge when it is imported, before any plugin of the app is installed, so the
		// names of the project reach it in the module of the package that holds them, rewritten wherever the app loads
		// it: on the server and on the client, from the build or, in the repository, from the source. The names are those
		// of `ui.merge` plus the ones the @theme of the app's sheet declares, read when the module loads.
		const mergeOptions = new Set([new URL('app/utils/merge-options.ts', source), new URL('app/utils/merge-options.js', import.meta.url)].map((file) => fileURLToPath(file).replaceAll('\\', '/')))
		const projectNames = () => mergedNames(options.merge, detectThemeNames(appStyles))
		/** The names that the recipes in use were compiled with. */
		let servedNames: string | undefined
		meeko.addVitePlugin({
			name: 'meeko-ui:merge',
			enforce: 'pre',
			load(this: { addWatchFile?(file: string): void }, id: string) {
				if (!mergeOptions.has(id.replace(/[?#].*$/, ''))) return
				const { files, code } = projectNames()
				for (const file of files) this.addWatchFile?.(file)
				servedNames = code
				return code === undefined ? undefined : { code, map: null }
			},
			// The names come from the sheet: when they change the recipes must compile again, and a module already in the page
			// cannot. Any other edit of the sheet is left to the hot update of its styles.
			async handleHotUpdate(context: { file: string; read(): string | Promise<string>; server: { moduleGraph: { getModulesByFile(file: string): Set<unknown> | undefined; invalidateModule(module: unknown): void }; ws: { send(payload: { type: 'full-reload' }): void } } }) {
				if (!extname(context.file).startsWith('.css')) return
				// A save empties the sheet before it writes it, and Vite announces the first of the two: `read` waits for the text.
				await context.read()
				const { files, code } = projectNames()
				if (code === servedNames || !files.includes(sheetPath(context.file))) return
				const { moduleGraph, ws } = context.server
				const reload = [...mergeOptions].flatMap((file) => [...(moduleGraph.getModulesByFile(file) ?? [])])
				if (!reload.length) return
				for (const module of reload) moduleGraph.invalidateModule(module)
				ws.send({ type: 'full-reload' })
			},
		})
		// Only the validated plain values reach the client, where every page reads them.
		const defaults = options.defaults && normalizeDefaults(options.defaults)
		if (defaults && Object.keys(defaults).length) meeko.addPlugin({ src: plugin('config'), options: defaults })

		// Without these options the components read the texts of the package, or the locale of i18n, by themselves.
		if (options.locale !== undefined || options.messages !== undefined)
			meeko.addPlugin({
				src: plugin('messages'),
				options: messagesConfig(options),
			})

		meeko.addAutoImports(['useModal', 'useModalInstance', 'useModalParam', 'useScrollLock', 'useScrolled', 'useToast'].map((name) => ({ name, from: '@meekojs/ui/runtime', scope: 'app' as const, componentOnly: true })))
		meeko.addVitePlugin({
			name: 'meeko-ui:components',
			resolveId(id: string) {
				if (id === 'virtual:meeko-ui-components') return components
			},
		})
		meeko.addPlugin(plugin('modal'))
		meeko.addPlugin(plugin('toast'))
		// The width of the gutter of the scrollbar, `--ui-scrollbar-gutter`, for the locks of the page and for the app.
		meeko.addPlugin(plugin('scrollbar-gutter'))
		// The progress of each navigation, with the times of this tab, for the bar at the top of the page.
		meeko.addPlugin(plugin('navigation-progress'))
		// The one compilation of the app's sheet, with the classes of UI and those of the app. Loaded only when
		// Vite resolves its configuration; it steps aside if the app already registers @tailwindcss/vite.
		meeko.addVitePlugin(tailwindPlugins())
		// Tailwind generates those classes and its editor extension offers them: the editor of Meeko leaves them to it.
		// Meeko before 1.12 has no class providers, and the module runs from 1.8.
		const providers: Partial<Pick<MeekoModuleContext, 'addClassProvider'>> = meeko
		providers.addClassProvider?.(tailwindClassProvider)
	},
})
