import type { ComponentMetadata } from './metadata.ts'
import type { SinceIndex } from './since.ts'
import type { Editing, SourceComponent, SourceMember } from './sources.ts'
import type { ComponentStyles } from './styles.ts'

import { versionsOf } from './since.ts'

/*
 * api.json: the API of each component, for the playground and the documentation, which read it instead of the sources.
 * AGENTS.md describes its shape.
 */

export interface ApiProp extends Editing {
	readonly name: string
	readonly type: string
	/** The JSDoc, in Spanish. */
	readonly description: string
	readonly default?: string
	/** Only when it is newer than its component. */
	readonly since?: string
	readonly required?: true
	readonly shape?: string
}

export interface ApiModel extends Editing {
	readonly name: string
	readonly type: string
	readonly default?: string
	readonly since?: string
}

export interface ApiMember extends SourceMember {
	readonly since?: string
}

export interface ApiComponent extends ComponentMetadata, ComponentStyles {
	readonly since: string
	/** The entry that registers it, when it is not the main one. */
	readonly module?: string
	/** How it is used, in Spanish and Markdown. */
	readonly notes?: string
	readonly props: readonly ApiProp[]
	readonly models: readonly ApiModel[]
	readonly snippets: readonly ApiMember[]
	readonly events: readonly ApiMember[]
	readonly attributes: boolean
}

/** The contents of api.json. */
export interface PackageApi {
	readonly version: string
	readonly components: Readonly<Record<string, ApiComponent>>
}

/** The API of the components, with what is written by hand about each one and the version of what came after it. */
export function packageApi(sources: Readonly<Record<string, SourceComponent>>, metadata: Readonly<Record<string, ComponentMetadata>>, since: SinceIndex): PackageApi {
	const components = Object.entries(sources).map(([name, { module, notes, props, models, snippets, events, parts, variables, attributes }]): [string, ApiComponent] => {
		const index = since.components[name]!
		const [propVersions, memberVersions] = [versionsOf(index.props), versionsOf(index.members)]
		const later = (version: string | undefined): { since?: string } => (version === undefined || version === index.since ? {} : { since: version })
		return [
			name,
			{
				group: metadata[name]!.group,
				summary: metadata[name]!.summary,
				since: index.since,
				...(module ? { module } : {}),
				...(notes ? { notes } : {}),
				props: props.map(({ required, control, options, shape, ...prop }) => ({ ...prop, ...later(propVersions.get(prop.name)), ...(required ? { required } : {}), control, ...(options ? { options } : {}), ...(shape ? { shape } : {}) })),
				models: models.map(({ control, options, ...model }) => ({ ...model, ...later(memberVersions.get(model.name)), control, ...(options ? { options } : {}) })),
				snippets: snippets.map((snippet) => ({ ...snippet, ...later(memberVersions.get(`snippet:${snippet.name}`)) })),
				events: events.map((event) => ({ ...event, ...later(memberVersions.get(`on:${event.name}`)) })),
				parts,
				variables,
				attributes,
			},
		]
	})
	return { version: since.version, components: Object.fromEntries(components) }
}

/** The text of api.json: one line per prop, model, snippet, event, part and variable, so a change is easy to review. */
export function apiText({ version, components }: PackageApi): string {
	const list = (items: readonly unknown[]): string => (items.length ? `[\n${items.map((item) => `\t\t\t\t${JSON.stringify(item)}`).join(',\n')}\n\t\t\t]` : '[]')
	const component = ([name, { props, models, snippets, events, parts, variables, ...rest }]: [string, ApiComponent]): string => {
		const lines = [...Object.entries(rest).map(([key, value]) => [key, JSON.stringify(value)]), ...Object.entries({ props, models, snippets, events, parts, variables }).map(([key, items]) => [key, list(items)])]
		return `\t\t${JSON.stringify(name)}: {\n${lines.map(([key, text]) => `\t\t\t${JSON.stringify(key)}: ${text}`).join(',\n')}\n\t\t}`
	}
	return `{\n\t"version": ${JSON.stringify(version)},\n\t"components": {\n${Object.entries(components).map(component).join(',\n')}\n\t}\n}\n`
}
