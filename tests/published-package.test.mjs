import assert from 'node:assert/strict'
import { cp, glob, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** Copies what npm publishes, the `files` of package.json, to a folder of the repository, so that its imports resolve. */
async function publishedPackage(context) {
	const parent = resolve('.meeko/tests')
	await mkdir(parent, { recursive: true })
	const root = await mkdtemp(join(parent, 'published-'))
	context.after(() => rm(root, { recursive: true, force: true }))
	const { files } = JSON.parse(await readFile('package.json', 'utf8'))
	for (const entry of ['package.json', ...files]) {
		for await (const path of entry.includes('*') ? glob(entry) : [entry]) await cp(path, join(root, path), { recursive: true })
	}
	return root
}

test('meeko dev uses the compiled files of an installed package, whose src/ only has sheets', async (context) => {
	const root = await publishedPackage(context)
	for (const [entry, components] of [
		['dist/index.js', 'dist/app/components/public'],
		['dist/module/editor.js', 'dist/app/components/optional'],
	]) {
		const { default: module } = await import(pathToFileURL(join(root, entry)).href)
		const directories = []
		const record = (directory, { generateTypesInDev }) => directories.push([resolve(fileURLToPath(directory)), generateTypesInDev])
		module.setup({}, { rootDir: root, dev: true, addComponentsDir: record, addStylesheet() {}, addAutoImports() {}, addPlugin() {}, addVitePlugin() {}, addPublicFile() {}, addHead() {}, addClassProvider() {}, warn() {} })
		assert.deepEqual(directories, [[join(root, components), false]], entry)
	}
})
