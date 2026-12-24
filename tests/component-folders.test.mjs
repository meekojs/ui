// The folders of src/app say who may use what: `components/public` and `components/optional` are registered in the app,
// `components/shared` and `lib` are for several components, and `internal/` and `logic.ts`, for the one that holds them.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const folder = 'app/components/'
const root = fileURLToPath(new URL(`../src/${folder}`, import.meta.url))
const components = globSync('**/*.meeko', { cwd: root }).map((path) => path.replaceAll('\\', '/'))

/** The folder that an `internal/` belongs to: that of `public/Blog/internal/BlogTags.meeko` is `public/Blog`. */
const ownerOf = (path) => path.slice(0, path.lastIndexOf('/internal/'))
/** The component that a file is a part of, by its first folder: `Blog` for `public/Blog/Posts/Index.meeko`. */
const familyOf = (path) => path.split('/')[1]

/** Each source of src/ with the ones that import it. */
const source = fileURLToPath(new URL('../src/', import.meta.url)).replaceAll('\\', '/')
const modules = globSync('**/*.{ts,meeko}', { cwd: source, exclude: ['**/*.d.meeko.ts'] }).map((path) => path.replaceAll('\\', '/'))
const users = new Map(modules.map((path) => [path, new Set()]))
for (const path of modules) {
	for (const [, specifier] of readFileSync(join(source, path), 'utf8').matchAll(/(?:from |import\()'(\.[^']+)'/g)) {
		const target = join(dirname(path), specifier)
		users.get(users.has(target) ? target : `${target}.ts`)?.add(path)
	}
}
/** The components that import one, by their path in src/app/components. */
const importers = new Map(components.map((path) => [path, new Set([...users.get(`${folder}${path}`)].filter((user) => user.startsWith(folder)).map((user) => user.slice(folder.length)))]))
const internal = components.filter((path) => path.includes('/internal/'))
const shared = components.filter((path) => path.startsWith('shared/') && !path.includes('/internal/'))

test('every component is in public, optional or shared', () => {
	assert.deepEqual([...new Set(components.map((path) => path.split('/')[0]))].sort(), ['optional', 'public', 'shared'])
})

test('a component of public or optional is the Index of its folder, and the rest of its parts are in internal', () => {
	assert.deepEqual(
		components.filter((path) => !path.startsWith('shared/') && !path.includes('/internal/') && !path.endsWith('/Index.meeko')),
		[],
	)
})

test('an internal component is only used by the one that holds it', () => {
	assert.ok(internal.length > 0)
	for (const path of internal) {
		assert.ok(importers.get(path).size > 0, `${path} is not used`)
		for (const importer of importers.get(path)) assert.ok(importer.startsWith(`${ownerOf(path)}/`), `${importer} imports ${path}: move it to shared/`)
	}
})

test('a shared component is used by two or more', () => {
	assert.ok(shared.length > 0)
	for (const path of shared) {
		const families = new Set([...importers.get(path)].map(familyOf))
		assert.ok(families.size > 1, `${path} is only used by ${[...families].join() || 'nobody'}: move it to its internal/`)
	}
})

test('the logic of a component is only used by it, and by the entries of the package', () => {
	const logic = modules.filter((path) => path.endsWith('/logic.ts'))
	assert.ok(logic.length > 0)
	for (const path of logic) {
		for (const user of users.get(path)) assert.ok(user.startsWith(`${dirname(path)}/`) || !user.includes('/'), `${user} imports ${path}: move it to lib/`)
	}
})

test('a module of lib is used by two or more components, or by the app itself', () => {
	/** Who ends up using a module of lib, through others of lib too: its components, or `app` for the plugins, the entries and the shared ones. */
	const reach = (path, seen = new Set()) => {
		if (seen.has(path)) return []
		seen.add(path)
		return [...users.get(path)].flatMap((user) => (user.startsWith('app/lib/') ? reach(user, seen) : /^app\/components\/(?:public|optional)\//.test(user) ? [familyOf(user.slice(folder.length))] : ['app', 'shared']))
	}
	const lib = modules.filter((path) => path.startsWith('app/lib/'))
	assert.ok(lib.length > 0)
	for (const path of lib) {
		const families = new Set(reach(path))
		assert.ok(families.size > 1, `${path} is only used by ${[...families].join() || 'nobody'}: move it to its logic.ts`)
	}
})
