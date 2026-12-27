import type { ClassProvider } from '@meekojs/meeko/framework'

import { defineMeekoModule } from '@meekojs/meeko/framework'
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { UIOptions } from './options'

import { normalizeDefaults } from './defaults'
import { resolveFonts } from './fonts'
import { messagesConfig, tokenStyles, validateOptions } from './options'
import { distDir, hasSource, indexComponentNames, realFile, sourceDir } from './paths'
import { hasTailwind, importsTailwind, tailwindPlugins } from './tailwind'
import { type ModuleGraph, type UsedFiles, usedFiles, usedSheets } from './used-styles'

declare module '@meekojs/meeko/framework' {
	interface MeekoConfig {
		readonly ui?: UIOptions
	}
}

/** Tailwind CSS and its editor extension, Tailwind CSS IntelliSense, which names the language of its stylesheets `tailwindcss`. */
const tailwindClassProvider: ClassProvider = { name: 'Tailwind CSS', vscode: ['bradlc.vscode-tailwindcss'], languages: ['tailwindcss'] }

/** `Features.DirSelector` of Lightning CSS, which minifies the sheets of `meeko build`: excluded, it leaves `:dir()` as it is. */
const lightningCssDirSelector = 1 << 2
/** What the module reads of the configuration of Vite to exclude it, besides what the app or Meeko already exclude. */
type LightningCssConfig = { readonly css?: { readonly lightningcss?: { readonly exclude?: number } } }

export default defineMeekoModule<UIOptions>({
	meta: {
		name: '@meekojs/ui',
		configKey: 'ui',
		compatibility: {
			meeko: '>=2.1 <3',
		},
	},
	defaults: {},
	setup(options, meeko) {
		validateOptions(options)

		const useSource = meeko.dev && hasSource()
		const app = new URL('app/', useSource ? sourceDir : distDir)
		const plugin = (name: string) => new URL(`plugins/${name}.${useSource ? 'ts' : 'js'}`, app)

		if (useSource) {
			meeko.addVitePlugin({
				name: 'meeko-ui:source-runtime',
				config: () => ({
					resolve: {
						alias: [{ find: /^@meekojs\/ui\/runtime$/, replacement: fileURLToPath(new URL('runtime.ts', sourceDir)) }],
					},
				}),
			})
		}
		const componentsDir = new URL('components/public', app)
		meeko.addComponentsDir(componentsDir, {
			prefix: 'UI',
			exclude: ['**/internal/**'],
			rename: indexComponentNames(componentsDir, 'UI'),
			generateTypesInDev: useSource,
		})

		// Plain CSS, registered before the sheet of the app: the first one declares the order of the layers (layers.css), so
		// the utilities of the app win over the components even if its sheet starts with Tailwind.
		const styles = (name: string) => new URL(`app/styles/${name}`, sourceDir)
		const stylesheets = ['reset.css', ...(options.base === false ? [] : ['base.css']), 'ui.css', 'component-sheets.css']
		for (const name of stylesheets) meeko.addStylesheet(styles(name))
		const isStylesheet = (file: string, name: string) => basename(file) === name && realFile(file) === realFile(fileURLToPath(styles(name)))
		// With CORS: fonts always load with it, and a document with an opaque origin, such as a sandboxed preview, is another origin.
		// Immutable: its path changes with its content, so the browser keeps it for a year.
		const fonts = resolveFonts(options, meeko.rootDir)
		for (const { path, file } of fonts.files) meeko.addPublicFile(path, () => readFile(file), { headers: { 'Access-Control-Allow-Origin': '*' }, immutable: true })
		const preloads = fonts.files.filter(({ preload }) => preload)
		if (preloads.length) meeko.addHead({ link: preloads.map(({ path }) => ({ rel: 'preload', href: `/${path}`, as: 'font', type: 'font/woff2', crossorigin: 'anonymous' })) })
		// The default targets of Vite turn `:dir(rtl)` into a list of languages (`:lang(ar, he, …)`), which neither follows the
		// `dir` of the page nor that of an element: the build would lose what `meeko dev` shows.
		meeko.addVitePlugin({
			name: 'meeko-ui:dir-selector',
			config: ({ css }: LightningCssConfig) => ({ css: { lightningcss: { exclude: (css?.lightningcss?.exclude ?? 0) | lightningCssDirSelector } } }),
		})
		// `@meekojs/ui` is served from its source, so Vite would find this one only as the first page hydrates, and would
		// reload it: what the visitor had already written would be lost.
		if (meeko.dev) meeko.addVitePlugin({ name: 'meeko-ui:dependencies', config: () => ({ optimizeDeps: { include: ['@meekojs/ui > @meekojs/icon'] } }) })
		const customTokens = fonts.css + tokenStyles(options.tokens)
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
		// component-sheets.css has the sheet of every component. The browser build knows which ones the app reaches and takes
		// the rest out; `meeko dev` keeps them all, so a new component does not recompile the sheet.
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
						if (!entries.length || !isStylesheet(file, 'component-sheets.css')) return
						const packageFolders = [fileURLToPath(sourceDir), fileURLToPath(distDir)]
						used ??= usedFiles(this, { root: meeko.rootDir, entries, registry: components, packageFolders, warn: (message) => meeko.warn(message) })
						const files = await used
						if (files) return { code: usedSheets(code, files), map: null }
					},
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
				if (id === 'virtual:meeko-ui-components') return realFile(components)
			},
		})
		meeko.addPlugin(plugin('modal'))
		meeko.addPlugin(plugin('toast'))
		// The width of the gutter of the scrollbar, `--ui-scrollbar-gutter`, for the locks of the page and for the app.
		meeko.addPlugin(plugin('scrollbar-gutter'))
		// The progress of each navigation, with the times of this tab, for the bar at the top of the page.
		meeko.addPlugin(plugin('navigation-progress'))
		// Tailwind is of the app: with its Vite plugin installed, the module registers it for the sheet of the app. Loaded only
		// when Vite resolves its configuration; it steps aside if the app already registers @tailwindcss/vite.
		if (hasTailwind()) {
			meeko.addVitePlugin(tailwindPlugins())
			// Tailwind generates those classes and its editor extension offers them: the editor of Meeko leaves them to it.
			meeko.addClassProvider(tailwindClassProvider)
			return
		}
		const appStyles = join(meeko.rootDir, 'app', 'styles', 'main.css')
		if (existsSync(appStyles) && importsTailwind(readFileSync(appStyles, 'utf8'))) meeko.warn('app/styles/main.css importa Tailwind, pero @meekojs/ui 3 ya no lo instala y sus utilidades no tendrán estilos. Instale tailwindcss y @tailwindcss/vite en la aplicación.')
	},
})
