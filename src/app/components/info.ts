/** The groups of the components in the catalog, in reading order. */
export const groups = ['structure', 'actions', 'forms', 'navigation', 'data', 'feedback', 'conversation'] as const

/**
 * What the sources of a component do not say: the `info.ts` beside its `Index.meeko`, with `P`, its props. Only
 * `bun run generate` reads it, so it is not published.
 */
export interface ComponentInfo<P> {
	readonly group: (typeof groups)[number]
	/** One line, in English, for an agent: what it is for. */
	readonly summary: string
	/**
	 * The props that take a base value in `ui.defaults`, where the component also takes `class` and `ui` if it has them.
	 * Without this list, not even an empty one, it is not in `ui.defaults`. Its JSDoc, in Spanish, is the one of its key there.
	 */
	readonly defaults?: ReadonlyArray<Exclude<keyof P, 'class' | 'ui'>>
}
