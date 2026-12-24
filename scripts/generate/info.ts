import ts from '@typescript/typescript6'
import { existsSync, readFileSync } from 'node:fs'

import type { ComponentMetadata } from './metadata.ts'

import { componentFiles, root } from './sources.ts'

/*
 * The `info.ts` of each component. It is read without running it, because two things are not values: the type of the
 * props, in its `satisfies`, and the JSDoc of `defaults`. `bun run check` checks it against its type.
 */

export interface SourceInfo extends ComponentMetadata {
	/** Its folder, from `src/app/components`: `public/Blog/Posts`. */
	readonly folder: string
	/** The type of its props as `ui.defaults` writes it: `UIChartProps<object>`. */
	readonly propsType: string
	/** The props that take a base value in `ui.defaults`; `undefined` if the component is not there. */
	readonly defaults?: readonly string[]
	/** The JSDoc of `defaults`, as it is written. */
	readonly defaultsDoc?: string
}

/** What the text of an `info.ts` says. */
export function parseInfo(text: string, folder: string): SourceInfo {
	const source = ts.createSourceFile('info.ts', text, ts.ScriptTarget.Latest, true)
	const exported = source.statements.find(ts.isExportAssignment)?.expression
	if (!exported || !ts.isSatisfiesExpression(exported) || !ts.isObjectLiteralExpression(exported.expression) || !ts.isTypeReferenceNode(exported.type)) throw new Error(`${folder}/info.ts must be \`export default { … } satisfies ComponentInfo<…>\``)
	const properties = new Map(exported.expression.properties.filter(ts.isPropertyAssignment).map((property) => [property.name.getText(), property]))
	const literal = (node: ts.Expression | undefined): string => {
		if (node && ts.isStringLiteralLike(node)) return node.text
		throw new Error(`${folder}/info.ts must only have literal texts`)
	}
	const defaults = properties.get('defaults')
	if (defaults && !ts.isArrayLiteralExpression(defaults.initializer)) throw new Error(`${folder}/info.ts must list its defaults`)
	const doc = defaults && ts.getJSDocCommentsAndTags(defaults).at(-1)?.getText()
	return {
		folder,
		group: literal(properties.get('group')?.initializer) as ComponentMetadata['group'],
		summary: literal(properties.get('summary')?.initializer),
		propsType: exported.type.typeArguments![0]!.getText(),
		...(defaults ? { defaults: (defaults.initializer as ts.ArrayLiteralExpression).elements.map(literal) } : {}),
		...(doc ? { defaultsDoc: doc } : {}),
	}
}

/** The `info.ts` of every component, by name; one without it is left out. */
export function readInfos(): Record<string, SourceInfo> {
	const base = `${root}/src/app/components/`
	return Object.fromEntries(
		componentFiles().flatMap(({ name, path }) => {
			const folder = path.slice(0, path.lastIndexOf('/'))
			const file = `${folder}/info.ts`
			return existsSync(file) ? [[name, parseInfo(readFileSync(file, 'utf8'), folder.slice(base.length))]] : []
		}),
	)
}
