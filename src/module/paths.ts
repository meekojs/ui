import { existsSync, realpathSync } from 'node:fs'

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
