import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { tsc } from '../scripts/meeko-package.mjs'

test('the declarations of the entries and of every component resolve in strict NodeNext without skipLibCheck', async (context) => {
	const declaration = await readFile(new URL('../dist/app/components/UIAlert.d.meeko.ts', import.meta.url), 'utf8')
	assert.match(declaration, /from ['"]\.\.\/types\/ui\.js['"]/)
	async function files(directory) {
		const entries = await readdir(directory, { withFileTypes: true })
		return (await Promise.all(entries.map((entry) => (entry.isDirectory() ? files(join(directory, entry.name)) : entry.name.endsWith('.d.meeko.ts') ? [join(directory, entry.name)] : [])))).flat()
	}
	const temporaryRoot = fileURLToPath(new URL('../.meeko/', import.meta.url))
	await mkdir(temporaryRoot, { recursive: true })
	const directory = await mkdtemp(join(temporaryRoot, 'declaration-inventory-'))
	context.after(() => rm(directory, { recursive: true, force: true }))
	const inventory = join(directory, 'all-components.ts')
	const declarations = await files(fileURLToPath(new URL('../dist/app/components/', import.meta.url)))
	assert.ok(declarations.length > 0)
	const imports = declarations.map((file, index) => `import type * as Component${index} from '${relative(directory, file).replaceAll('\\', '/')}';`)
	await writeFile(inventory, imports.join('\n') + '\nexport type AllComponents = [' + declarations.map((_file, index) => `typeof Component${index}`).join(', ') + '];\n')
	const entries = ['index', 'runtime'].map((name) => fileURLToPath(new URL(`../dist/${name}.d.ts`, import.meta.url)))
	execFileSync(process.execPath, [tsc, '--ignoreConfig', '--noEmit', '--strict', '--allowImportingTsExtensions', '--allowArbitraryExtensions', '--target', 'es2022', '--module', 'nodenext', '--moduleResolution', 'nodenext', inventory, ...entries], { stdio: 'pipe' })
})
