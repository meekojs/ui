import { realpathSync } from 'node:fs'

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
