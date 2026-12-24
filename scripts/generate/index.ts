// Writes what is generated from the sources, all of it committed: the hues of the styles, the index of the sheets, the
// types of the components and of `ui.defaults`, the drawings of the icons, since.json, catalog.json and api.json. It needs neither the network nor the history of Git.
//
//   bun run generate         writes the files that are out of date
//   bun run generate:check   fails and names them, without writing
import { writeFileSync } from 'node:fs'

import type { PackageCatalog } from './catalog.ts'
import type { Manifest } from './files.ts'
import type { SinceIndex } from './since.ts'

import { huesSheet, paletteSheet, tailwindHuesSheet } from '../build-hues.mjs'
import { apiText, packageApi } from './api.ts'
import { catalogText, packageCatalog } from './catalog.ts'
import { defaultProps, defaultsProblems, defaultsTypes } from './defaults.ts'
import { componentTypes } from './exports.ts'
import { readJson, readText } from './files.ts'
import { iconDrawings } from './icons.ts'
import { readInfos } from './info.ts'
import { metadataProblems, modules, publicEntries } from './metadata.ts'
import { componentSheets } from './sheets.ts'
import { componentSymbols, exportNames, sinceIndex, sinceText } from './since.ts'
import { readComponents, root } from './sources.ts'

const manifest = readJson<Manifest>('package.json')
const components = readComponents()
const infos = readInfos()
/** A snippet or an event that has no JSDoc on purpose: the key of <UIThemeToggle> is any of its names. */
const undescribed: ReadonlySet<string> = new Set(['UIThemeToggle <key>'])

const problems = [
	...metadataProblems(Object.keys(components), infos, 'its info.ts'),
	...defaultsProblems(infos, components),
	...metadataProblems(publicEntries(manifest.exports), modules, 'scripts/generate/metadata.ts'),
	...Object.entries(components).flatMap(([name, { props, snippets, events }]) => [
		...props.filter(({ description }) => !description).map((prop) => `${name}: the prop ${prop.name} has no JSDoc in its types.ts`),
		...[...snippets.map((member) => ({ kind: 'snippet', ...member })), ...events.map((member) => ({ kind: 'event', ...member }))].filter((member) => !member.description && !undescribed.has(`${name} ${member.name}`)).map((member) => `${name}: the ${member.kind} ${member.name} has no JSDoc where it is declared`),
	]),
]
if (problems.length) {
	console.error(`Nothing was generated:\n- ${problems.join('\n- ')}`)
	process.exit(1)
}

const sources: Readonly<Record<string, string>> = {
	'src/app/lib/theme/icons.generated.ts': iconDrawings(),
	'src/app/types/components.generated.ts': componentTypes(),
	'src/app/types/defaults.generated.ts': defaultsTypes(infos, components),
	'src/module/default-props.generated.ts': defaultProps(infos),
}
const symbols = { exports: exportNames(manifest.exports, (path) => sources[path] ?? readText(path) ?? ''), components: Object.fromEntries(Object.entries(components).map(([name, component]) => [name, componentSymbols(component)])) }
const since = sinceIndex(symbols, readJson<SinceIndex>('since.json'), manifest.version)
const files: Readonly<Record<string, string>> = {
	...sources,
	'src/app/styles/hues.css': huesSheet(),
	'src/app/styles/tailwind-hues.css': tailwindHuesSheet(),
	'src/app/styles/palette.css': paletteSheet(readText('src/app/styles/palette.css') ?? ''),
	'src/app/styles/component-sheets.css': componentSheets(),
	'since.json': sinceText(since),
	'catalog.json': catalogText(packageCatalog(manifest, infos, since, readJson<PackageCatalog>('catalog.json'))),
	'api.json': apiText(packageApi(components, infos, since)),
}
const outdated = Object.entries(files).filter(([path, text]) => readText(path) !== text)
if (process.argv.includes('--check')) {
	// `bun run new` leaves what is to be written marked, and it would be published.
	const unwritten = Object.entries(components).filter(([name, component]) => JSON.stringify([infos[name], component]).includes('TODO'))
	if (unwritten.length) {
		console.error(`Write what says TODO in its info.ts and its types.ts: ${unwritten.map(([name]) => name).join(', ')}`)
		process.exitCode = 1
	}
	if (outdated.length) {
		console.error(`Out of date, run \`bun run generate\` and commit: ${outdated.map(([path]) => path).join(', ')}`)
		process.exitCode = 1
	}
} else {
	for (const [path, text] of outdated) writeFileSync(`${root}/${path}`, text)
	console.log(outdated.length ? `Written: ${outdated.map(([path]) => path).join(', ')}` : 'Everything was up to date')
}
