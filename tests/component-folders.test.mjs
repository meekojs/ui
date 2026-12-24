// The folders of src/app/components say who may use a component: `public` and `optional` are registered in the app,
// `shared` is for several of them and `internal` for the one that holds it.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../src/app/components/', import.meta.url))
const components = globSync('**/*.meeko', { cwd: root }).map((path) => path.replaceAll('\\', '/'))

/** The folder that an `internal/` belongs to: that of `public/Blog/internal/BlogTags.meeko` is `public/Blog`. */
const ownerOf = (path) => path.slice(0, path.lastIndexOf('/internal/'))
/** The component that a file is a part of, by its first folder: `Blog` for `public/Blog/Posts/Index.meeko`. */
const familyOf = (path) => path.split('/')[1]

/** Each component with the ones that import it. */
const importers = new Map(components.map((path) => [path, new Set()]))
for (const path of components) {
	for (const [, specifier] of readFileSync(join(root.replaceAll('\\', '/'), path), 'utf8').matchAll(/from '(\.[^']+\.meeko)'/g)) importers.get(join(dirname(path), specifier)).add(path)
}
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
