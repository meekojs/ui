import { createRequire } from 'node:module'
import { join } from 'node:path'

/** What this module reads of the configuration of Vite. */
interface ViteConfig {
	readonly plugins?: readonly { readonly name?: string }[]
}

/** With quotes or with `url()`, whole or a part of it. */
const tailwindImport = /@import\s+(?:url\(\s*)?['"]tailwindcss(?:\/[^'"]*)?['"]/

const importsTailwind = (css: string) => tailwindImport.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))

/** What only an app that compiles it with PostCSS has: the plugin of version 4, or version 3, which is its own plugin. */
const postcssFiles = ['@tailwindcss/postcss', 'tailwindcss/base.css']

/** Vite reads the configuration of PostCSS by itself, and nobody else knows which plugins it has. */
const hasPostcss = (rootDir: string) => {
	const { resolve } = createRequire(join(rootDir, 'package.json'))
	return postcssFiles.some((file) => {
		try {
			return Boolean(resolve(file))
		} catch {
			return false
		}
	})
}

/** Up to version 4 this package registered the plugin of Tailwind. Without it, the page comes out without its utilities and nobody says why. */
export const tailwindWarning = (rootDir: string, warn: (message: string) => void) => {
	let isCompiled = false
	let isSaid = false
	return {
		name: 'meeko-ui:tailwind',
		enforce: 'pre' as const,
		configResolved({ plugins = [] }: ViteConfig) {
			isCompiled = plugins.some(({ name }) => name?.startsWith('@tailwindcss/vite')) || hasPostcss(rootDir)
		},
		transform(code: string, id: string) {
			if (isSaid || isCompiled || !/\.css(?:\?|$)/.test(id) || !importsTailwind(code)) return
			isSaid = true
			warn(`${id.replace(/\?.*$/, '')} importa Tailwind y nada lo compila: sus utilidades no tendrán estilos. Desde la 5, @meekojs/ui no registra @tailwindcss/vite; hazlo en tu app como explica el apartado 4 de MIGRATION.md.`)
		},
	}
}
