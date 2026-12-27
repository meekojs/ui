import { globSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const source = resolve(root, 'src')
const distribution = resolve(root, 'dist')
const components = resolve(source, 'app/components')

/**
 * The source file of a component by its name: `Button` is `components/public/Button/Index.meeko`, `LayoutDefault` is
 * `components/public/Layout/Default/Index.meeko`, `Icon` is `components/shared/Icon.meeko` and `ModalInstance` the one
 * of `components/public/App/internal/`. `undefined` for a name that is no component.
 */
export function componentFile(name) {
	// A component in a subfolder takes its folder in the name: `LayoutDefault` is `Layout/Default`, `ItemGroup` is `Item/Group`.
	const folders = [name, name.replace(/([a-z])([A-Z])/, '$1/$2')]
	const [file] = globSync([...folders.map((folder) => `{public,optional}/${folder}/Index.meeko`), `shared/${name}.meeko`, `*/**/internal/${name}.meeko`], { cwd: components })
	return file && resolve(components, file)
}

/** The sources that a test has read, by the name it gives their copy: the page of a test has none, even if a component is called alike. */
const read = new Map()

/** The source of a component by its name, as {@link componentFile} finds it. */
export async function readComponent(name) {
	const file = componentFile(name)
	if (!file) throw new Error(`No component ${name}`)
	read.set(name, file)
	return readFile(file, 'utf8')
}

/** The name that the copy of a component gets beside the page of a test: `Button/Index.meeko` is `Button.ts`. */
function copyName(file) {
	const [, ...parts] = relative(components, file)
		.replace(/\.meeko$/, '')
		.split(/[\\/]/)
	if (parts.at(-1) === 'Index') parts.pop()
	if (parts.includes('internal')) return parts.at(-1)
	return parts.join('')
}

/** The names of the copies that a component imports: the other components of the package, internal or not. */
export function importedCopies(name, code) {
	return [...code.matchAll(/from ["'](\.[^"']*\.meeko)["']/g)].map(([, specifier]) => copyName(resolve(dirname(read.get(name)), specifier)))
}

/** The components `names` and the ones they import, each once, with their source: what a test that compiles them by hand has to write. */
export async function sourcesWithImports(names) {
	const sources = new Map()
	const add = async (name) => {
		if (sources.has(name)) return
		sources.set(name, await readComponent(name))
		for (const imported of importedCopies(name, sources.get(name))) await add(imported)
	}
	for (const name of names) await add(name)
	return sources
}

/**
 * Rewrites the relative import of a component compiled in a temporary folder: another component is
 * its copy beside it (`./Icon.ts`), and a module of the package is its build in `dist`. `name` is the
 * component that holds the import, as it was read with {@link readComponent}; the page of a test, that is no
 * component, only imports the copies.
 *
 * @param {string} specifier The specifier as the component wrote it.
 * @param {string} name Name of the component, for {@link componentFile}.
 * @returns {string} The `from "..."` that replaces it.
 */
export function relink(specifier, name) {
	const file = read.get(name)
	if (!file) return `from "${specifier.replace(/\.meeko$/, '.ts')}"`
	const target = resolve(dirname(file), specifier)
	if (target.endsWith('.meeko')) return `from "./${copyName(target)}.ts"`
	const built = resolve(distribution, relative(source, target))
	return `from ${JSON.stringify(pathToFileURL(`${built}.js`).href)}`
}

/** Applies {@link relink} to every relative import of the compiled `code` of a component. */
export const relinkImports = (code, name) => code.replace(/from ["'](\.[^"']*)["']/g, (_, specifier) => relink(specifier, name))
