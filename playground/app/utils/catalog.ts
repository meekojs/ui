import api from '@meekojs/ui/api.json'

/** How a control of the panel edits a prop or a model: `none` is only shown as information. */
export type ControlKind = 'select' | 'boolean' | 'number' | 'text' | 'none'

export interface ApiMember {
	readonly name: string
	readonly type?: string
	readonly description?: string
	readonly default?: string
	readonly required?: boolean
	readonly shape?: string
	readonly control?: ControlKind
	readonly options?: readonly (string | number | boolean)[]
	readonly params?: readonly string[]
}

/** A part of `ui` with its class, or a variable of the sheet with its default. */
export interface ApiStyle {
	readonly name: string
	readonly class?: string
	readonly default?: string
}

export interface ApiComponent {
	readonly group: string
	readonly summary: string
	/** How it is used, in Markdown. */
	readonly notes?: string
	readonly module?: string
	readonly props: readonly ApiMember[]
	readonly models: readonly ApiMember[]
	readonly snippets: readonly ApiMember[]
	readonly events: readonly ApiMember[]
	readonly parts: readonly ApiStyle[]
	readonly variables: readonly ApiStyle[]
}

export interface CatalogEntry extends ApiComponent {
	/** `UIInputOTP` */
	readonly name: string
	/** `InputOTP`, the name of its demo. */
	readonly demo: string
	/** `input-otp`, its route. */
	readonly slug: string
}

export const groupLabels = {
	actions: 'Acciones y texto',
	forms: 'Formularios',
	navigation: 'Navegación',
	data: 'Datos',
	feedback: 'Avisos y capas',
	structure: 'Estructura',
	conversation: 'Conversación e IA',
} as const

const slugOf = (name: string): string =>
	name
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()

export const catalog: readonly CatalogEntry[] = Object.entries(api.components as unknown as Record<string, ApiComponent>).map(([name, component]) => {
	const demo = name.slice('UI'.length)
	// The page shows plain text: the marks of Markdown of the summary are left out.
	return { ...component, summary: component.summary.replaceAll('`', ''), name, demo, slug: slugOf(demo) }
})

export const findComponent = (slug: string): CatalogEntry | undefined => catalog.find((entry) => entry.slug === slug)

/** Lowercase without accents, so that «navegacion» finds «Navegación». */
const fold = (text: string): string =>
	text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()

/** The components whose name, route, summary or group contain every word of the query. */
export function searchCatalog(query: string): readonly CatalogEntry[] {
	const words = fold(query).split(/\s+/).filter(Boolean)
	if (words.length === 0) return catalog
	return catalog.filter((entry) => {
		const text = fold(`${entry.name} ${entry.slug} ${entry.summary} ${groupLabels[entry.group as keyof typeof groupLabels] ?? entry.group}`)
		return words.every((word) => text.includes(word))
	})
}

/** The entries by group, in the order of `groupLabels`; a group without entries is left out. */
export function groupCatalog(entries: readonly CatalogEntry[]): { readonly id: string; readonly label: string; readonly entries: readonly CatalogEntry[] }[] {
	return Object.entries(groupLabels)
		.map(([id, label]) => ({ id, label, entries: entries.filter((entry) => entry.group === id) }))
		.filter((group) => group.entries.length > 0)
}
