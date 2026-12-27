import type { ComponentInfo } from '../../src/app/components/info.ts'

import { groups } from '../../src/app/components/info.ts'

/*
 * What the sources cannot say, written by hand: the group and the one-line purpose of each component (its info.ts) and
 * the description of each entry of `exports` (below). A component or an entry without its line fails the generation.
 */

export type ComponentMetadata = Pick<ComponentInfo<object>, 'group' | 'summary'>

export interface ModuleMetadata {
	readonly summary: string
	/** The guide of the public MCP server that covers it, with `#section`. */
	readonly guide?: string
}

/** The entries of `exports`, in reading order. */
export const modules: Readonly<Record<string, ModuleMetadata>> = {
	'.': { summary: 'The Meeko module of the UI kit: registers the `UI*` components and their styles, and types its options and tokens.', guide: 'tooling#@meekojs/ui' },
	'./runtime': { summary: 'Composables, utilities and the `UI<Name>Props` types: `useModal`, `useModalParam`, `useUILocales`, `copyText` and `withViewTransition`.' },
	'./editor': { summary: 'The light half of the Markdown editor: the splicer of the source and the types of `UIMarkdownEditor`.' },
	'./editor/module': { summary: 'The Meeko module that registers `UIMarkdownEditor` and its lazy editor chunk.' },
	'./hues': { summary: 'Optional CSS with the raw Radix hues and their tones, which the package leaves out of its sheets.' },
	'./tailwind.css': { summary: 'Optional bridge for an app with Tailwind 4: the tokens as utilities, such as `bg-ui-surface` and `text-tone-11`.' },
	'./tailwind-hues.css': { summary: 'The raw Radix hues as Tailwind utilities, such as `bg-crimson-3`; it needs `@meekojs/ui/hues`.' },
	'./styles/code.css': { summary: 'The code blocks of rendered Markdown, with the look of `UICodeBlock`.' },
	'./styles/fonts.css': { summary: 'The Geist and Geist Mono variable fonts, self-hosted.' },
	'./styles/layers.css': { summary: 'The order of the CSS layers of UI, for the sheet of a package whose components go on top of it.' },
	'./styles/prose.css': { summary: 'The `ui-prose` class: long-form text rendered from Markdown, with a reading measure.' },
}

/** The entries of `exports` that no application imports: data about the package. */
const dataEntries = new Set(['./api.json', './package.json'])

/** The entries of `exports` that need a description. */
export const publicEntries = (exports: Readonly<Record<string, unknown>>): string[] => Object.keys(exports).filter((entry) => !dataEntries.has(entry))

/** The disagreements between a list of names and what is written by hand about them, one sentence each. */
export function metadataProblems(names: readonly string[], metadata: Readonly<Record<string, { readonly summary: string; readonly group?: string }>>, file: string): string[] {
	const known = new Set(names)
	return [
		...names.filter((name) => !metadata[name]).map((name) => `${name} has no entry in ${file}`),
		...Object.keys(metadata)
			.filter((name) => !known.has(name))
			.map((name) => `${file} describes ${name}, which no longer exists`),
		...Object.entries(metadata).flatMap(([name, { summary, group }]) => [...(summary.trim() ? [] : [`${name} has an empty summary in ${file}`]), ...(group === undefined || (groups as readonly string[]).includes(group) ? [] : [`${name} has the unknown group "${group}" in ${file} (use ${groups.join(', ')})`])]),
	]
}
