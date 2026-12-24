// The sheets of src/ and the code that writes their classes, for the tests that go through all of them.
import { globSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path/posix'
import { fileURLToPath } from 'node:url'

import { kebab } from '../../scripts/generate/names.ts'
import { parseCss } from './css-rules.mjs'

const root = fileURLToPath(new URL('../../src/', import.meta.url))
/** The files of src/ that match a pattern, by their path from there. */
export const list = (pattern) => globSync(pattern, { cwd: root }).map((path) => path.replaceAll('\\', '/'))
export const read = (path) => readFileSync(`${root}/${path}`, 'utf8')
const sheet = (path) => ({ path, css: read(path), tree: parseCss(read(path)) })

/** The sheet of each component, with the class of its root: `Item/Group/style.css` is `ui-item-group`. */
export const sheets = list('app/components/{public,optional}/**/style.css').map((path) => ({ ...sheet(path), name: `ui-${dirname(path).split('/').slice(3).map(kebab).join('-')}` }))
/** The pieces that several components import. */
export const shared = list('app/styles/shared/*.css').map(sheet)
/** The sheets that are of no component: the tokens, the context, the content and the pieces. */
export const styles = [...list('app/styles/*.css').map(sheet), ...shared]

/** What writes the classes, by its path: the templates and the code beside them, without comments. */
export const code = new Map(
	list('app/{components,lib,plugins}/**/*.{meeko,ts}')
		.filter((path) => !path.endsWith('.d.meeko.ts') && !path.endsWith('/info.ts'))
		.map((path) => [
			path,
			read(path)
				.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')
				.replace(/(^|\s)\/\/[^\n]*/g, '$1'),
		]),
)

/** Whether a block of {@link parseCss} is a rule, not an at-rule. */
export const isRule = ({ prelude }) => !prelude.startsWith('@')
