import { defineMeekoModule } from '@meekojs/meeko/framework'
import { readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { UIOptions } from './options'

import { resolveFonts } from './fonts'
import { messagesConfig, tokenStyles, validateOptions } from './options'
import { distDir, hasSource, realFile, sourceDir } from './paths'
import { tailwindWarning } from './tailwind'

declare module '@meekojs/meeko/framework' {
	interface MeekoConfig {
		readonly ui?: UIOptions
	}
}

/** Las funciones de `@meekojs/ui/runtime` que una página usa sin importarlas. */
const composables = ['useConfirm', 'useDateShortcuts', 'useDragScroll', 'useFieldValue', 'useFullscreen', 'useKeydown', 'useLocalZone', 'useModal', 'useModalInstance', 'useReorder', 'useRowFocus', 'useSearchFilters', 'useToast', 'useUIMessages']

/** With CORS: a document with an opaque origin, such as a sandboxed preview, is another origin. */
const publicHeaders = { 'Access-Control-Allow-Origin': '*' }

/** What Vite asks of a plugin to find a module. */
interface Resolver {
	resolve: (id: string) => Promise<null | object>
}

const iconsId = '\0meeko-ui:icons'

/** Public: a page or a layout with another font puts its own link in the place of this one, with the same key. */
const FONT_PRELOAD_KEY = 'meeko-ui-font'

/** In `ui.css`, what declares Geist. */
const GEIST_IMPORT = /@import\s+['"]\.\/fonts\.css['"];?/

export default defineMeekoModule<UIOptions>({
	meta: {
		name: '@meekojs/ui',
		configKey: 'ui',
		compatibility: {
			meeko: '>=2.18 <3',
		},
	},
	defaults: {},
	setup(options, meeko) {
		validateOptions(options)

		const useSource = meeko.dev && hasSource()
		const app = new URL('app/', useSource ? sourceDir : distDir)

		if (useSource)
			meeko.addVitePlugin({
				name: 'meeko-ui:source-runtime',
				config: () => ({
					resolve: {
						alias: [
							{ find: /^@meekojs\/ui\/runtime$/, replacement: fileURLToPath(new URL('runtime.ts', sourceDir)) },
							{ find: /^@meekojs\/ui\/components\/(?=\w+\.meeko$)/, replacement: fileURLToPath(new URL('app/components/', sourceDir)) },
						],
					},
				}),
			})

		meeko.addComponentsDir(new URL('components', app), { exclude: ['internal/**'], generateTypesInDev: useSource })
		meeko.addAutoImports(composables.map((name) => ({ componentOnly: true, from: '@meekojs/ui/runtime', name, scope: 'app' as const })))

		// Registered before the sheet of the app: the first one declares the order of the layers.
		const styles = new URL('app/styles/ui.css', sourceDir)
		meeko.addStylesheet(styles)

		// Immutable: its path changes with its content, so the browser keeps it for a year.
		const fonts = resolveFonts(options, meeko.rootDir)
		for (const { file, path } of fonts.files) meeko.addPublicFile(path, () => readFile(file), { headers: publicHeaders, immutable: true })
		const preloads = fonts.files.filter(({ preload }) => preload)
		if (preloads.length) meeko.addHead({ link: preloads.map(({ path }) => ({ key: FONT_PRELOAD_KEY, rel: 'preload', href: `/${path}`, as: 'font', type: 'font/woff2', crossorigin: 'anonymous' })) })

		// As files, the browser only asks for those that are in sight. An old one is shown while it is asked for again: without it they would blink on each load.
		const flags = fileURLToPath(new URL('app/flags/', sourceDir))
		for (const name of readdirSync(flags)) meeko.addPublicFile(`_meeko-ui/flags/${name}`, () => readFile(join(flags, name)), { headers: { ...publicHeaders, 'Cache-Control': 'public, max-age=604800, stale-while-revalidate=31536000' } })

		// `@meekojs/ui` is served from its source, so Vite would find this one only as the first page hydrates, and would
		// reload it: what the visitor had already written would be lost.
		if (meeko.dev) meeko.addVitePlugin({ name: 'meeko-ui:dependencies', config: () => ({ optimizeDeps: { include: ['@meekojs/ui > @meekojs/icon'] } }) })

		meeko.addVitePlugin(tailwindWarning(meeko.rootDir, (message) => meeko.warn(message)))

		const custom = fonts.css + tokenStyles(options.tokens)
		if (custom || !fonts.hasGeist)
			meeko.addVitePlugin({
				name: 'meeko-ui:tokens',
				enforce: 'pre',
				transform: {
					order: 'pre',
					handler(code: string, id: string) {
						const file = id.replace(/[?#].*$/, '')
						if (basename(file) === 'ui.css' && realFile(file) === realFile(fileURLToPath(styles))) return { code: `${fonts.hasGeist ? code : code.replace(GEIST_IMPORT, '')}\n${custom}`, map: null }
					},
				},
			})

		// Without these options the pieces read their own texts, in the language of i18n, by themselves.
		if (options.locale !== undefined || options.messages !== undefined) meeko.addPlugin({ options: messagesConfig(options), src: new URL(`plugins/messages.${useSource ? 'ts' : 'js'}`, app) })

		const components = join(meeko.rootDir, '.meeko', 'generated', 'components.ts')
		meeko.addVitePlugin({
			name: 'meeko-ui:app',
			resolveId(id: string) {
				// The components of the app, which `useModal` opens by their name.
				if (id === 'virtual:meeko-ui-components') return realFile(components)
				if (id === 'virtual:meeko-ui-icons') return iconsId
			},
			// The icons of the app that are chosen by data, such as those of the links of a sidebar: `icon.include` says which ones.
			async load(this: Resolver, id: string) {
				if (id === iconsId) return (await this.resolve('virtual:meeko-icon')) ? `export { icons } from 'virtual:meeko-icon'` : 'export const icons = {}'
			},
		})
	},
})
