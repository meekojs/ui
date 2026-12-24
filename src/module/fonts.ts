import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { UIFonts, UIOptions } from '../app/types/config'

import { sourceDir } from './paths'

/** A font file that the app serves: its public path, where it is on disk, and whether every page preloads it. */
export interface FontFile {
	readonly path: string
	readonly file: string
	readonly preload: boolean
}

/** The part of the `metadata.json` of a Fontsource package that UI reads. */
interface FontMetadata {
	readonly id: string
	readonly family: string
	readonly category: string
	readonly defSubset: string
}

interface FontPackage {
	/** Value of `font-family`: the family and the generic one that replaces it while it loads. */
	readonly family: string
	/** Its `@font-face` rules, with the public path of each file. */
	readonly css: string
	readonly files: ReadonlyArray<Omit<FontFile, 'preload'>>
	/** Public path of the upright file of its main subset, the one of the first text. */
	readonly main: string | undefined
}

/** The variable that each role of `ui.fonts` sets, and the older token that sets it too. */
export const fontRoles = {
	sans: { variable: '--ui-font-sans', token: 'font' },
	mono: { variable: '--ui-font-mono', token: 'fontMono' },
	display: { variable: '--ui-font-display', token: undefined },
} as const satisfies Record<keyof UIFonts, { readonly variable: string; readonly token: 'font' | 'fontMono' | undefined }>

/** A path of its own: a module's public file that collides with an app's `public/` breaks `meeko build`. */
const publicFolder = '_meeko-ui/fonts'

/**
 * The fonts that `fonts.css` declares. The first 8 hex digits of the SHA-256 of each file are in its name, and
 * `fonts.css` names it too: a new font is a new URL.
 */
const geistFiles = [
	'geist-sans-variable-3626eba5.woff2',
	'geist-sans-cyrillic-ext-wght-2317fa4b.woff2',
	'geist-sans-cyrillic-wght-68944396.woff2',
	'geist-sans-vietnamese-wght-8fa40e5d.woff2',
	'geist-sans-latin-ext-wght-824f485b.woff2',
	'geist-sans-latin-wght-19f9c925.woff2',
	'geist-mono-variable-5d93ee62.woff2',
	'geist-mono-cyrillic-ext-wght-cd880099.woff2',
	'geist-mono-cyrillic-wght-4866787f.woff2',
	'geist-mono-symbols2-wght-5bb66d83.woff2',
	'geist-mono-vietnamese-wght-d39b6088.woff2',
	'geist-mono-latin-ext-wght-1a189eb9.woff2',
	'geist-mono-latin-wght-684ad5b5.woff2',
]
const geistMain = `${publicFolder}/geist-sans-latin-wght-19f9c925.woff2`
/** `Geist` or `Geist Variable` in a `font-family`, but not `Geist Mono`. */
const namesGeist = /\bGeist\b(?! Mono)/

/** The sheets of a package that UI declares: a static font has one per weight, and these are `--ui-font-weight-*`. */
const variableSheets = ['index.css', 'wght-italic.css']
const staticSheets = ['400.css', '500.css', '600.css', '700.css', '400-italic.css']

const genericFamilies: Readonly<Record<string, string>> = { serif: 'serif', monospace: 'ui-monospace, monospace' }

/**
 * Reads a package of Fontsource installed in the app. Its files are served like Geist, and not through Vite, which
 * inlines the small ones as `data:` (`font-src 'self'` blocks them) and gives no URL to preload.
 */
function fontPackage(name: string, role: string, rootDir: string): FontPackage {
	let folder: string
	try {
		folder = dirname(createRequire(join(rootDir, 'package.json')).resolve(`${name}/metadata.json`))
	} catch (cause) {
		throw new TypeError(`ui: fonts.${role}: ${name} is not installed in the app; add it to its dependencies`, { cause })
	}
	const readJson = <T>(file: string) => JSON.parse(readFileSync(join(folder, file), 'utf8')) as T
	const { id, family, category, defSubset } = readJson<FontMetadata>('metadata.json')
	const { version } = readJson<{ readonly version: string }>('package.json')
	const variable = name.startsWith('@fontsource-variable/')

	const available = (variable ? variableSheets : staticSheets).filter((sheet) => existsSync(join(folder, sheet)))
	// A font with other weights, such as only 300, has them in index.css.
	const sheets = available.length ? available : ['index.css']
	// A version of a package never changes, so its number in the path does the work of a hash.
	const publicPath = (file: string) => `${publicFolder}/${id}-${version}/${file}`
	const names = new Set<string>()
	const css = sheets
		.map((sheet) => readFileSync(join(folder, sheet), 'utf8'))
		.join('\n')
		// The .woff that follows the .woff2 of a static font is for browsers that UI does not support.
		.replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '')
		.replace(/url\(["']?\.\/files\/([^"')/]+\.woff2)["']?\)/g, (_, file: string) => {
			names.add(file)
			return `url('/${publicPath(file)}')`
		})
	if (!names.size) throw new TypeError(`ui: fonts.${role}: ${name}@${version} has no .woff2 files that UI can read`)

	// `open-sans-latin-wght-normal.woff2`, and not `open-sans-latin-ext-wght-normal.woff2`.
	const main = [...names].find((file) => file.startsWith(`${id}-${defSubset}-`) && /^[^-]+-normal\.woff2$/.test(file.slice(`${id}-${defSubset}-`.length)))
	return {
		family: `'${family}${variable ? ' Variable' : ''}', ${genericFamilies[category] ?? 'system-ui, sans-serif'}`,
		css,
		files: [...names].map((file) => ({ path: publicPath(file), file: join(folder, 'files', file) })),
		main: main && publicPath(main),
	}
}

/**
 * The files to serve and the CSS of `ui.fonts`. Only the main subset of the interface font is preloaded, and none when
 * `ui.tokens.font` names a font that UI does not serve: the rest loads when a page uses it.
 */
export function resolveFonts({ fonts = {}, tokens }: UIOptions, rootDir: string): { readonly css: string; readonly files: readonly FontFile[] } {
	const roles = Object.entries(fonts) as Array<[keyof UIFonts, string]>
	const packages = new Map<string, FontPackage>()
	for (const [role, name] of roles) if (!packages.has(name)) packages.set(name, fontPackage(name, role, rootDir))

	const geistIsUsed = tokens?.font === undefined || namesGeist.test(tokens.font)
	const preloaded = fonts.sans ? packages.get(fonts.sans)?.main : geistIsUsed ? geistMain : undefined
	const geist = geistFiles.map((name) => ({ path: `${publicFolder}/${name}`, file: fileURLToPath(new URL(`app/styles/fonts/${name}`, sourceDir)) }))
	const files = [...geist, ...[...packages.values()].flatMap((font) => font.files)].map((font) => ({ ...font, preload: font.path === preloaded }))
	if (!roles.length) return { css: '', files }

	const variables = roles.map(([role, name]) => `  ${fontRoles[role].variable}: ${packages.get(name)!.family};`)
	const faces = [...packages.values()].map(({ css }) => css)
	return { css: `\n${faces.join('\n')}\n:root, [data-theme] {\n${variables.join('\n')}\n}\n`, files }
}
