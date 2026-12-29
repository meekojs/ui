import { createRequire } from 'node:module'
import { join } from 'node:path'

/** What this module reads of the configuration of Vite. */
interface ViteConfig {
	readonly plugins?: readonly { readonly name?: string }[]
}

/** With quotes or with `url()`, whole or a part of it. */
const tailwindImport = /@import\s+(?:url\(\s*)?['"]tailwindcss(?:\/[^'"]*)?['"]/

const importsTailwind = (css: string) => tailwindImport.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))

/** The other way of using it: Vite reads its configuration by itself, and nobody else knows which plugins it has. */
const hasPostcss = (rootDir: string) => {
	try {
		createRequire(join(rootDir, 'package.json')).resolve('@tailwindcss/postcss')
		return true
	} catch {
		return false
	}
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
