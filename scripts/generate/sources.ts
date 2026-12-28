import ts from '@typescript/typescript6'
import { basename } from 'node:path'

import { readText, root, sourceFiles } from './files.ts'
import { sharedMembers, sharedProps } from './sharedDescriptions.ts'

/*
 * The public API of the pieces, read from the declarations that `meeko types` writes in `.meeko/types/src`: there a piece
 * has its props, models, snippets and events as types, with the JSDoc that the editor shows. A prop that a piece passes
 * to another one, as UIPopover does to its card, is a prop of both.
 */

export interface SourceProp {
	readonly name: string
	readonly type: string
	readonly description?: string
	readonly default?: string
	/** Whether every alternative of the type of the props requires it. */
	readonly required?: true
}

export interface SourceModel {
	/** `model` for the unnamed one, `model:name` for the others, as a template binds them. */
	readonly name: string
	readonly type: string
}

export interface SourceMember {
	readonly name: string
	readonly description?: string
	/** The names of what it gives: `item(item, current)`. */
	readonly params: readonly string[]
}

export interface SourceComponent {
	/** What its source says of how it is used. */
	readonly notes?: string
	/** Whether it also takes the attributes of its HTML element, which are not among the props. */
	readonly attributes?: true
	readonly props: readonly SourceProp[]
	readonly models: readonly SourceModel[]
	readonly snippets: readonly SourceMember[]
	readonly events: readonly SourceMember[]
}

const declarations = `${root}/.meeko/types/src/app/components`

const oneLine = (text: string): string => text.replaceAll(/\s+/g, ' ').trim()

/** The comment that opens the script of a piece. */
const notesOf = (name: string): string | undefined => {
	const script = readText(`src/app/components/${name}.meeko`)!.replaceAll(/^\timport .*\n/gm, '')
	const comment = /^<script[^>]*>\n\s*((?:\t\/\/.*\n)+)/.exec(script)?.[1]
	return comment && oneLine(comment.replaceAll(/^\t\/\/ ?/gm, ''))
}

/** The HTML elements that an attribute is of, when the type of a prop is only that. */
const elementsOf = (type: string): string[] => {
	const elements = type.split(' | ').map((part) => /^AttributeValueOf<"(\w+)", "[\w-]+">$/.exec(part)?.[1])
	return elements.every((element) => element !== undefined) ? elements : []
}

/** The members of the object that a type is, or that it is given: `Emits<{ … }>`. */
const membersIn = (node: ts.TypeNode | undefined): readonly ts.TypeElement[] => {
	if (!node) return []
	if (ts.isTypeLiteralNode(node)) return node.members
	if (ts.isTypeReferenceNode(node)) return node.typeArguments?.flatMap(membersIn) ?? []
	return ts.isIntersectionTypeNode(node) ? node.types.flatMap(membersIn) : []
}

export function readComponents(): Record<string, SourceComponent> {
	const files = sourceFiles('src/app/components/*.meeko').map((file) => `${declarations}/${basename(file, '.meeko')}.d.meeko.ts`)
	const program = ts.createProgram(files, {
		allowArbitraryExtensions: true,
		lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		noEmit: true,
		rootDirs: [`${root}/src`, `${root}/.meeko/types/src`],
		skipLibCheck: true,
		strict: true,
		types: [],
	})
	const checker = program.getTypeChecker()

	/** What its JSDoc says or, without one, what it means in every piece. */
	const describe = (symbols: readonly (ts.Symbol | undefined)[], shared: string | undefined): { description?: string } => {
		const description = symbols.map((symbol) => oneLine(ts.displayPartsToString(symbol?.getDocumentationComment(checker)))).find(Boolean) ?? shared
		return description ? { description } : {}
	}

	const read = (file: string): SourceComponent => {
		const source = program.getSourceFile(file)
		if (!source) throw new Error(`${file} does not exist: run \`bun scripts/declare-components.mjs\``)
		const types = new Map(source.statements.filter(ts.isTypeAliasDeclaration).map((alias) => [alias.name.text, alias]))
		const members = (name: string) => membersIn(types.get(name)?.type)
		const nameOf = (member: ts.TypeElement) => (member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) ? member.name.text : '')
		const typeOf = (member: ts.TypeElement) => (ts.isPropertySignature(member) ? member.type : undefined)

		const defaults = new Map(
			members('ComponentDefaults').flatMap((member) => {
				const type = typeOf(member)
				return type && ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal) ? [[nameOf(member), type.literal.text] as const] : []
			}),
		)

		// Meeko only gives the first name to those of a piece that also has events or models.
		const declared = types.get('__MeekoDeclaredProps') ?? types.get('__MeekoComponentProps')
		const type = declared && checker.getTypeAtLocation(declared.name)
		const alternatives = type ? (type.isUnion() ? type.types : [type]) : []
		const found = new Map<string, ts.Symbol[]>()
		for (const alternative of alternatives) for (const prop of checker.getPropertiesOfType(alternative)) found.set(prop.name, [...(found.get(prop.name) ?? []), prop])
		const typeText = (symbol: ts.Symbol): string => {
			const written = symbol.declarations?.map((node) => (ts.isPropertySignature(node) ? node.type?.getText() : undefined)).find(Boolean)
			return oneLine(written ?? checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, source), source, ts.TypeFormatFlags.NoTruncation)).replaceAll(/import\("[^"]*"\)\.|^\| | \| undefined$/g, '')
		}

		const props = [...found]
			.map(([name, symbols]): SourceProp => {
				const isRequired = symbols.length === alternatives.length && symbols.every((symbol) => !(symbol.flags & ts.SymbolFlags.Optional))
				const value = defaults.get(name)
				return { name, type: [...new Set(symbols.flatMap((symbol) => typeText(symbol).split(/ \| (?=[^()<>{}]*$)/)))].join(' | '), ...describe(symbols, sharedProps[name]), ...(value === undefined ? {} : { default: value }), ...(isRequired ? { required: true } : {}) }
			})
			.toSorted((first, second) => (first.name < second.name ? -1 : 1))
		// Every element has this one: it says which one a piece is. The `href` of a button is of another, and it is a prop.
		const elements = new Set(elementsOf(props.find(({ name }) => name === 'accesskey')?.type ?? ''))
		// `modelValue` is the model of a piece that it passes everything to, and it is already among the models.
		const isAttribute = (type: string) => elementsOf(type).some((element) => elements.has(element))
		const own = props.filter(({ default: value, name, type: written }) => name !== 'modelValue' && (value !== undefined || !isAttribute(written)))

		const readMembers = (list: string, kind: 'on' | 'snippet'): SourceMember[] =>
			members(list).map((member) => {
				const given = typeOf(member)
				const params = given && ts.isTupleTypeNode(given) ? given.elements.map((element, place) => (ts.isNamedTupleMember(element) ? element.name.text : `value${place || ''}`)) : []
				const name = nameOf(member)
				return { name, ...describe([checker.getSymbolAtLocation(member.name!)], sharedMembers[`${kind}:${name}`]), params }
			})

		const notes = notesOf(basename(file, '.d.meeko.ts'))
		return {
			...(notes ? { notes } : {}),
			...(elements.size ? { attributes: true } : {}),
			props: own,
			models: members('__MeekoModels').map((member) => ({ name: nameOf(member) === 'default' ? 'model' : `model:${nameOf(member)}`, type: oneLine(typeOf(member)?.getText() ?? '') })),
			snippets: readMembers('__MeekoSnippets', 'snippet'),
			events: readMembers('__MeekoEmits', 'on'),
		}
	}

	return Object.fromEntries(files.map((file) => [basename(file, '.d.meeko.ts'), read(file)]))
}
