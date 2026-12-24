import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** The package as it was built, `dist/`, with the same folders as the sources. */
export const distDir = new URL('../', import.meta.url)

/** The sources, next to `dist/`: only the repository has them all, since the published package keeps just its sheets. */
export const sourceDir = new URL('../src/', distDir)

/** Whether `meeko dev` can compile the components from their source. */
export const hasSource = (): boolean => existsSync(new URL('index.ts', sourceDir))

/**
 * The real path of a file, with `/`, to compare two of them: the bundler follows links and short Windows names
 * (`RUNNER~1`), and the other paths keep the ones the project was opened with. An id that is no file stays as it is.
 */
export function realFile(path: string): string {
	const slashes = (value: string): string => value.replaceAll('\\', '/')
	try {
		return slashes(realpathSync.native(path))
	} catch {
		return slashes(path)
	}
}

/**
 * The `rename` of a components folder whose components are `X/Index.meeko`: each one by the name of its folder
 * (`Button/Index` is `UIButton`, `Layout/Default/Index` is `UILayoutDefault`). Meeko gives that name by itself,
 * but it also registers `UIButtonIndex` as a deprecated alias, kept for the projects whose components were
 * named so before Meeko 1.8; UI never had those names, so they are left out. Internal components are skipped,
 * as the `exclude` of the folder does.
 */
export function indexComponentNames(directory: URL, prefix: string): Record<string, string> {
	const names: Record<string, string> = {}
	for (const entry of readdirSync(fileURLToPath(directory), { recursive: true }) as string[]) {
		const path = entry.replaceAll('\\', '/')
		if (!/(?:^|\/)Index\.meeko$/.test(path) || path.split('/').includes('internal')) continue
		const folders = path.split('/').slice(0, -1)
		if (folders.length) names[path.replace(/\.meeko$/, '')] = prefix + folders.join('')
	}
	return names
}
