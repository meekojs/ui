import { generatedHeader, readJson, readText, sourceFiles } from './files.ts'

/*
 * src/app/utils/icons.generated.ts: the drawings of the icons that the pieces name, `lucide:check`, taken from Lucide in
 * the format of `@meekojs/icon`. They go inside the package, so an app needs neither the collection nor the module of the
 * icons.
 */

interface Collection {
	readonly aliases: Readonly<Record<string, undefined | { readonly parent: string }>>
	readonly height: number
	readonly icons: Readonly<Record<string, undefined | { readonly body: string }>>
	readonly width: number
}

export const iconsFile = 'src/app/utils/icons.generated.ts'

export const iconDrawings = (): string => {
	const { aliases, height, icons, width } = readJson<Collection>('node_modules/@iconify-json/lucide/icons.json')
	const code = sourceFiles('src/app/**/*.{ts,meeko}').filter((file) => file !== iconsFile)
	const names = new Set(code.flatMap((file) => [...readText(file)!.matchAll(/lucide:([a-z0-9-]+)/g)].map(([, name]) => name!)))
	const lines = [...names].toSorted().map((name) => {
		const body = icons[aliases[name]?.parent ?? name]?.body
		if (body === undefined) throw new Error(`Lucide has no icon "${name}"`)
		return `\t'lucide:${name}': ['0 0 ${width} ${height}', ${JSON.stringify(body)
			.replaceAll("'", String.raw`\'`)
			.replaceAll(/^"|"$/g, "'")
			.replaceAll(String.raw`\"`, '"')}],\n`
	})
	return `${generatedHeader}import type { IconData } from '@meekojs/icon'

/** The icons that the pieces draw, by name. */
export const icons: Readonly<Record<string, IconData>> = {\n${lines.join('')}}
`
}
