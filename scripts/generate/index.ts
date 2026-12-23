// Writes what is generated from the sources, all of it committed: the treatments and the hues of the styles,
// since.json, catalog.json and api.json. It needs neither the network nor the history of Git.
//
//   bun run generate         writes the files that are out of date
//   bun run generate:check   fails and names them, without writing
import { writeFileSync } from 'node:fs'

import type { PackageCatalog } from './catalog.ts'
import type { Manifest } from './files.ts'
import type { ComponentMetadata } from './metadata.ts'
import type { SinceIndex } from './since.ts'

import { huesSource, treatmentsSource } from '../build-appearance.mjs'
import { huesSheet, paletteSheet } from '../build-hues.mjs'
import { apiText, packageApi } from './api.ts'
import { catalogText, packageCatalog } from './catalog.ts'
import { readJson, readText } from './files.ts'
import { metadataProblems, modules, publicEntries } from './metadata.ts'
import { componentSheets } from './sheets.ts'
import { componentSymbols, exportNames, sinceIndex, sinceText } from './since.ts'
import { readComponents, root } from './sources.ts'

const manifest = readJson<Manifest>('package.json')
const metadata = readJson<Record<string, ComponentMetadata>>('scripts/generate/components.json')
const components = readComponents()
/** A snippet or an event that has no JSDoc on purpose: the key of <UIThemeToggle> is any of its names. */
const undescribed: ReadonlySet<string> = new Set(['UIThemeToggle <key>'])

const problems = [
	...metadataProblems(Object.keys(components), metadata, 'scripts/generate/components.json'),
	...metadataProblems(publicEntries(manifest.exports), modules, 'scripts/generate/metadata.ts'),
	...Object.entries(components).flatMap(([name, { props, snippets, events, undeclared }]) => [
		...props.filter(({ description }) => !description).map((prop) => `${name}: the prop ${prop.name} has no JSDoc in its types.ts`),
		...[...snippets.map((member) => ({ kind: 'snippet', ...member })), ...events.map((member) => ({ kind: 'event', ...member }))].filter((member) => !member.description && !undescribed.has(`${name} ${member.name}`)).map((member) => `${name}: the ${member.kind} ${member.name} has no JSDoc where it is declared`),
		...undeclared.map((variant) => `${name}: the variant ${variant} of its recipe is not declared in its types.ts, with JSDoc`),
	]),
]
if (problems.length) {
	console.error(`Nothing was generated:\n- ${problems.join('\n- ')}`)
	process.exit(1)
}

const symbols = { exports: exportNames(manifest.exports), components: Object.fromEntries(Object.entries(components).map(([name, component]) => [name, componentSymbols(component)])) }
const since = sinceIndex(symbols, readJson<SinceIndex>('since.json'), manifest.version)
const files: Readonly<Record<string, string>> = {
	'src/app/theme/base/treatments.ts': treatmentsSource(),
	'src/app/theme/base/hues.ts': huesSource(),
	'src/app/styles/hues.css': huesSheet(),
	'src/app/styles/palette.css': paletteSheet(readText('src/app/styles/palette.css') ?? ''),
	'src/app/styles/component-sheets.css': componentSheets(),
	'since.json': sinceText(since),
	'catalog.json': catalogText(packageCatalog(manifest, metadata, since, readJson<PackageCatalog>('catalog.json'))),
	'api.json': apiText(packageApi(components, metadata, since)),
}
const outdated = Object.entries(files).filter(([path, text]) => readText(path) !== text)
if (process.argv.includes('--check')) {
	if (outdated.length) {
		console.error(`Out of date, run \`bun run generate\` and commit: ${outdated.map(([path]) => path).join(', ')}`)
		process.exitCode = 1
	}
} else {
	for (const [path, text] of outdated) writeFileSync(`${root}/${path}`, text)
	console.log(outdated.length ? `Written: ${outdated.map(([path]) => path).join(', ')}` : 'Everything was up to date')
}
