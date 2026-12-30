import type { ComponentMetadata } from './metadata.ts'
import type { SinceIndex } from './since.ts'
import type { SourceComponent, SourceMember, SourceModel, SourceProp } from './sources.ts'

import { stableClasses, stableUtilities } from './classes.ts'
import { versionsOf } from './since.ts'

/*
 * api.json: the API of each component, for the documentation, which reads it instead of the sources. AGENTS.md
 * describes its shape.
 */

/** Only when it is newer than its component. */
interface Later {
	readonly since?: string
}

export interface ApiComponent extends ComponentMetadata {
	readonly since: string
	readonly notes?: string
	readonly attributes?: true
	/** The classes that the sheet of an app may name, by part. */
	readonly classes?: Readonly<Record<string, string>>
	readonly props: ReadonlyArray<Later & SourceProp>
	readonly models: ReadonlyArray<Later & SourceModel>
	readonly snippets: ReadonlyArray<Later & SourceMember>
	readonly events: ReadonlyArray<Later & SourceMember>
}

/** The contents of api.json. */
export interface PackageApi {
	readonly version: string
	/** The classes that an app writes in its own elements, and what each one does. */
	readonly utilities: Readonly<Record<string, string>>
	readonly components: Readonly<Record<string, ApiComponent>>
}

/** The API of the components, with what is written by hand about each one and the version of what came after it. */
export function packageApi(sources: Readonly<Record<string, SourceComponent>>, metadata: Readonly<Record<string, ComponentMetadata>>, since: SinceIndex): PackageApi {
	const components = Object.entries(sources).map(([name, { attributes, events, models, notes, props, snippets }]): [string, ApiComponent] => {
		const index = since.components[name]!
		const [propVersions, memberVersions] = [versionsOf(index.props), versionsOf(index.members)]
		const later = (version: string | undefined): Later => (version === undefined || version === index.since ? {} : { since: version })
		return [
			name,
			{
				group: metadata[name]!.group,
				summary: metadata[name]!.summary,
				since: index.since,
				...(notes ? { notes } : {}),
				...(attributes ? { attributes } : {}),
				...(stableClasses[name] ? { classes: stableClasses[name] } : {}),
				props: props.map((prop) => ({ ...prop, ...later(propVersions.get(prop.name)) })),
				models: models.map((model) => ({ ...model, ...later(memberVersions.get(model.name)) })),
				snippets: snippets.map((snippet) => ({ ...snippet, ...later(memberVersions.get(`snippet:${snippet.name}`)) })),
				events: events.map((event) => ({ ...event, ...later(memberVersions.get(`on:${event.name}`)) })),
			},
		]
	})
	return { version: since.version, utilities: stableUtilities, components: Object.fromEntries(components) }
}

/** The text of api.json: one line per prop, model, snippet and event, so a change is easy to review. */
export function apiText({ components, utilities, version }: PackageApi): string {
	const list = (items: readonly unknown[]): string => (items.length ? `[\n${items.map((item) => `\t\t\t\t${JSON.stringify(item)}`).join(',\n')}\n\t\t\t]` : '[]')
	const component = ([name, api]: [string, ApiComponent]): string => {
		const lines = Object.entries(api).map(([key, value]) => `\t\t\t${JSON.stringify(key)}: ${Array.isArray(value) ? list(value) : JSON.stringify(value)}`)
		return `\t\t${JSON.stringify(name)}: {\n${lines.join(',\n')}\n\t\t}`
	}
	return `{\n\t"version": ${JSON.stringify(version)},\n\t"utilities": ${JSON.stringify(utilities)},\n\t"components": {\n${Object.entries(components).map(component).join(',\n')}\n\t}\n}\n`
}
