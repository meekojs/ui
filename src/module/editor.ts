import { defineMeekoModule } from '@meekojs/meeko/framework'

import { distDir, hasSource, indexComponentNames, sourceDir } from './paths'

/** What the browser imports from the editor chunk: `meeko dev` prebundles them before the first visit. */
const browserDependencies = [
	'@codemirror/lang-css',
	'@codemirror/lang-html',
	'@codemirror/lang-javascript',
	'@codemirror/lang-json',
	'@codemirror/language',
	'@codemirror/view',
	'@lezer/highlight',
	'@milkdown/crepe/builder',
	'@milkdown/crepe/feature/block-edit',
	'@milkdown/crepe/feature/code-mirror',
	'@milkdown/crepe/feature/cursor',
	'@milkdown/crepe/feature/link-tooltip',
	'@milkdown/crepe/feature/list-item',
	'@milkdown/crepe/feature/placeholder',
	'@milkdown/crepe/feature/table',
	'@milkdown/crepe/feature/toolbar',
	'@milkdown/kit/core',
	'@milkdown/kit/plugin/upload',
	'@milkdown/kit/preset/commonmark',
	'@milkdown/kit/prose/state',
	'@milkdown/kit/utils',
] as const

/**
 * Módulo que registra `<UIMarkdownEditor>` en una aplicación. Va aparte de `@meekojs/ui` porque el
 * registro de componentes de Meeko genera un `import()` por cada componente: dentro del módulo
 * principal, Crepe sería un chunk del build de cualquier web, y fallaría sin sus dependencias
 * opcionales.
 *
 * @since 1.8.0
 * @deprecated Registra `@meekojs/editor`, su paquete propio: este módulo se retira en la 4.0.
 * @example
 * ```ts
 * import { defineMeekoConfig } from '@meekojs/meeko/framework'
 *
 * export default defineMeekoConfig({
 * 	modules: ['@meekojs/ui', '@meekojs/ui/editor'],
 * })
 * ```
 */
export default defineMeekoModule({
	meta: {
		name: '@meekojs/ui/editor',
		compatibility: {
			meeko: '>=2.1 <3',
		},
	},
	setup(_options, meeko) {
		meeko.warn('@meekojs/ui/editor está obsoleto y se retira en @meekojs/ui 4.0. Instale @meekojs/editor y póngalo en su lugar en modules: https://github.com/meekojs/editor#desde-meekojsuieditor')
		const useSource = meeko.dev && hasSource()
		const components = new URL('app/components/optional', useSource ? sourceDir : distDir)
		meeko.addComponentsDir(components, { prefix: 'UI', exclude: ['**/internal/**'], rename: indexComponentNames(components, 'UI'), generateTypesInDev: useSource })
		// The theme and the shell, without Crepe: they keep the marker of the first paint in its place.
		meeko.addStylesheet(new URL('app/components/optional/MarkdownEditor/theme.css', sourceDir))
		meeko.addVitePlugin({
			name: 'meeko-ui:editor',
			config: () => ({
				// Milkdown renders its menus with the Vue that comes inside its chunk: no Options API and no
				// devtools there, and no warning in the console for flags nobody set.
				define: {
					__VUE_OPTIONS_API__: 'false',
					__VUE_PROD_DEVTOOLS__: 'false',
					__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
				},
				// `@meekojs/ui` is served from its source, so Vite would find these only on the first visit
				// to the editor, and would reload the page in the middle of it.
				optimizeDeps: { include: browserDependencies.map((name) => `@meekojs/ui > ${name}`) },
			}),
		})
	},
})
