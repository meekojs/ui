import ts from '@typescript/typescript6'
import { globSync, readFileSync } from 'node:fs'

import { generatedHeader } from './defaults.ts'
import { root } from './sources.ts'

const isExported = (statement: ts.Statement): statement is ts.InterfaceDeclaration | ts.TypeAliasDeclaration => (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) && (statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) ?? false)

/** The types that a `types.ts` publishes: the ones it declares, except those with `@internal` in their JSDoc, and the ones of another file that it exports. */
export function publicTypes(text: string): string[] {
	const { statements } = ts.createSourceFile('types.ts', text, ts.ScriptTarget.Latest, true)
	const declared = statements.filter(isExported).filter((statement) => !ts.getJSDocTags(statement).some(({ tagName }) => tagName.text === 'internal'))
	const passed = statements.filter(ts.isExportDeclaration).flatMap(({ exportClause }) => (exportClause && ts.isNamedExports(exportClause) ? [...exportClause.elements] : []))
	return [...declared, ...passed].map(({ name }) => name.text).sort()
}

/** src/app/types/components.generated.ts: the types of the components of `@meekojs/ui`, which its runtime entry exports. Those of an optional one come with its own entry. */
export function componentTypes(): string {
	const files = globSync('src/app/components/public/**/types.ts', { cwd: root })
		.map((path) => path.replaceAll('\\', '/'))
		.sort()
	const lines = files.flatMap((path) => {
		const names = publicTypes(readFileSync(`${root}/${path}`, 'utf8'))
		return names.length ? [`export type { ${names.join(', ')} } from '${path.replace('src/app/', '../').replace(/\.ts$/, '')}'\n`] : []
	})
	return generatedHeader + lines.join('')
}
