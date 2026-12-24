import type { SourceComponent, SourceMember } from './sources.ts'

import { newSince, releasedSince, unreleased } from './files.ts'

/*
 * since.json: the version that added each component, prop, event, model, snippet, field of a prop and named export.
 * `meeko check` compares it with the version that an app declares (MEEK153). The stored file is the only history: a
 * symbol keeps its version, and a new one is `unreleased` until the version of the package goes up.
 */

/** Names by the version that added them, the oldest first. */
export type NamesByVersion = Readonly<Record<string, readonly string[]>>

/** The contents of since.json. */
export interface SinceIndex {
	/** The version of the package that the index was written for. */
	readonly version: string
	/** Named exports of the entries of the package: functions, constants and types. */
	readonly exports: NamesByVersion
	readonly components: Readonly<Record<string, { readonly since: string; readonly props: NamesByVersion; readonly members?: NamesByVersion }>>
}

/** The public symbols of the sources, without versions. */
export interface Symbols {
	readonly exports: readonly string[]
	/** The props of each component, and its events, models, snippets and fields of its props. */
	readonly components: Readonly<Record<string, { readonly props: readonly string[]; readonly members: readonly string[] }>>
}

/** Props that every component takes, which the index does not repeat. */
const universalProps = new Set(['class', 'ui'])

/** The props and members of a component as the index names them: `on:select`, `model:open`, `snippet:row`, `items.badge`. */
export function componentSymbols({ props, models, events, snippets, fields }: SourceComponent): Symbols['components'][string] {
	// An index signature, `panel-<id>`, names no member that a template writes.
	const named = (prefix: string, members: readonly SourceMember[]): string[] => members.filter(({ name }) => /^[\w$-]+$/.test(name)).map(({ name }) => `${prefix}:${name}`)
	return {
		props: props.map(({ name }) => name).filter((name) => !universalProps.has(name)),
		members: [...models.map(({ name }) => name), ...named('on', events), ...named('snippet', snippets), ...fields],
	}
}

/** The names that the `export { … } from` of an entry publishes, and those of the files of its `export type * from`, which `read` gives. */
export function entryExports(source: string, read: (path: string) => string = () => ''): string[] {
	const names = [...source.matchAll(/^export (?:type )?\{([^}]*)\}/gm)].flatMap((match) =>
		match[1]!
			.split(',')
			.map((name) =>
				name
					.trim()
					.replace(/^type /, '')
					.replace(/^.* as /, ''),
			)
			.filter((name) => name && name !== 'default'),
	)
	return [...names, ...[...source.matchAll(/^export type \* from '\.\/(.*)'/gm)].flatMap(([, path]) => entryExports(read(`src/${path}.ts`)))]
}

/** The named exports of the entries of the package, whose text gives `read`: the files of its `exports` that are in `src/` itself. A module has only its default. */
export function exportNames(exports: Readonly<Record<string, unknown>>, read: (path: string) => string): string[] {
	const entries = Object.values(exports).flatMap((target) =>
		target && typeof target === 'object' && 'types' in target
			? [
					String(target.types)
						.replace(/^\.\/dist\//, 'src/')
						.replace(/\.d\.ts$/, '.ts'),
				]
			: [],
	)
	return [...new Set(entries.filter((entry) => /^src\/\w+\.ts$/.test(entry)).flatMap((entry) => entryExports(read(entry), read)))]
}

const compareVersions = (left: string, right: string): number => {
	if (left === unreleased || right === unreleased) return Number(left === unreleased) - Number(right === unreleased)
	const [a, b] = [left, right].map((version) => version.split('.').map(Number))
	return a![0]! - b![0]! || a![1]! - b![1]! || a![2]! - b![2]!
}

/** The version of each name of an index. */
export const versionsOf = (names: NamesByVersion = {}): Map<string, string> => new Map(Object.entries(names).flatMap(([version, list]) => list.map((name) => [name, version] as const)))

/** The index of `symbols` for `version` of the package, from the stored one. */
export function sinceIndex(symbols: Symbols, stored: SinceIndex, version: string): SinceIndex {
	const added = newSince(stored.version, version)
	const byVersion = (names: readonly string[], known: NamesByVersion | undefined): NamesByVersion => {
		const versions = versionsOf(known)
		const groups = Map.groupBy([...new Set(names)].sort(), (name) => releasedSince(versions.get(name) ?? added, stored.version, version))
		return Object.fromEntries([...groups].sort(([left], [right]) => compareVersions(left, right)))
	}
	return {
		version,
		exports: byVersion(symbols.exports, stored.exports),
		components: Object.fromEntries(
			Object.entries(symbols.components)
				.sort(([left], [right]) => (left < right ? -1 : 1))
				.map(([component, { props, members }]) => {
					const known = stored.components[component]
					return [
						component,
						{
							since: releasedSince(known?.since ?? added, stored.version, version),
							props: byVersion(props, known?.props),
							...(members.length ? { members: byVersion(members, known?.members) } : {}),
						},
					]
				}),
		),
	}
}

/** The text of since.json: one line per version of each component, so a change is easy to review. */
export function sinceText(index: SinceIndex): string {
	const versions = (names: NamesByVersion, indent: string): string => {
		const lines = Object.entries(names).map(([version, list]) => `${indent}\t${JSON.stringify(version)}: ${JSON.stringify(list)}`)
		return lines.length ? `{\n${lines.join(',\n')}\n${indent}}` : '{}'
	}
	const components = Object.entries(index.components).map(([name, { since, props, members }]) => `\t\t${JSON.stringify(name)}: { "since": ${JSON.stringify(since)}, "props": ${versions(props, '\t\t')}${members ? `, "members": ${versions(members, '\t\t')}` : ''} }`)
	return `{\n\t"version": ${JSON.stringify(index.version)},\n\t"exports": ${versions(index.exports, '\t')},\n\t"components": {\n${components.join(',\n')}\n\t}\n}\n`
}
