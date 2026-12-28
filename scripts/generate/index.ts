// Writes what is generated from the sources, all of it committed: the props of the components as types, the drawings of
// the icons, since.json, catalog.json and api.json. It needs neither the network nor the history of Git.
//
//   bun run generate         writes the files that are out of date
//   bun run generate:check   fails and names them, without writing
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

import type { PackageCatalog } from './catalog.ts'
import type { Manifest } from './files.ts'
import type { SinceIndex } from './since.ts'

import { apiText, packageApi } from './api.ts'
import { catalogText, packageCatalog } from './catalog.ts'
import { componentTypes, publicComponents } from './exports.ts'
import { readJson, readText, root } from './files.ts'
import { iconDrawings, iconsFile } from './icons.ts'
import { components as metadata, metadataProblems, modules, publicEntries } from './metadata.ts'
import { componentSymbols, exportNames, sinceIndex, sinceText } from './since.ts'
import { readComponents } from './sources.ts'

const manifest = readJson<Manifest>('package.json')

const problems = [...metadataProblems(publicComponents(), metadata), ...metadataProblems(publicEntries(manifest.exports), modules)]
if (problems.length) {
	console.error(`Nothing was generated:\n- ${problems.join('\n- ')}`)
	process.exit(1)
}

const isCheck = process.argv.includes('--check')
const outdated: string[] = []
const save = (files: Readonly<Record<string, string>>): void => {
	for (const [path, text] of Object.entries(files)) {
		if (readText(path) === text) continue
		outdated.push(path)
		if (!isCheck) writeFileSync(`${root}/${path}`, text)
	}
}

const sources: Readonly<Record<string, string>> = {
	[iconsFile]: iconDrawings(),
	'src/app/types/components.generated.ts': componentTypes(),
}
save(sources)

// The components import the previous ones, and the rest is read from their declarations.
const declared = spawnSync(process.execPath, ['scripts/declare-components.mjs'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true })
if (declared.status !== 0) process.exit(declared.status ?? 1)

const components = readComponents()
const symbols = { exports: exportNames(manifest.exports, (path) => sources[path] ?? readText(path) ?? ''), components: Object.fromEntries(Object.entries(components).map(([name, component]) => [name, componentSymbols(component)])) }
const since = sinceIndex(symbols, readJson<SinceIndex>('since.json'), manifest.version)
save({
	'since.json': sinceText(since),
	'catalog.json': catalogText(packageCatalog(manifest, metadata, since, readJson<PackageCatalog>('catalog.json'))),
	'api.json': apiText(packageApi(components, metadata, since)),
})

if (!outdated.length) console.log('Everything was up to date')
else if (isCheck) {
	console.error(`Out of date, run \`bun run generate\` and commit: ${outdated.join(', ')}`)
	process.exitCode = 1
} else console.log(`Written: ${outdated.join(', ')}`)
