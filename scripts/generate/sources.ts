import ts from '@typescript/typescript6'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import type { ComponentStyles } from './styles.ts'

import { componentStyles } from './styles.ts'

/*
 * The public API of the components, read from their sources with the TypeScript checker: the type and the
 * description of a prop come from the JSDoc of `UI<Name>Props` (the same text the editor shows), and the models,
 * snippets and events from their macros in the `<script>` of the component. The default of a prop is the one of
 * `defineProps` and, without it, the one its JSDoc states or else the one it gives to `look()`.
 */

/** The root of the repository with `/`, as TypeScript names the files it asks the host for, also on Windows. */
export const root = fileURLToPath(new URL('../../', import.meta.url))
	.replaceAll('\\', '/')
	.replace(/\/$/, '')

/** What edits a value by hand: a list of literals, a check box, a number, a text or nothing simple. */
export type Control = 'boolean' | 'none' | 'number' | 'select' | 'text'

/** How a playground edits a value. */
export interface Editing {
	readonly control: Control
	/** Every value the type takes, only for `select`. */
	readonly options?: ReadonlyArray<boolean | number | string>
}

export interface SourceProp extends Editing {
	readonly name: string
	readonly type: string
	readonly description: string
	readonly default?: string
	/** Whether every alternative of the type of the props requires it. */
	readonly required: boolean
	/** The short shape of an array of objects: `{title, description?, …}[]`. */
	readonly shape?: string
}

export interface SourceModel extends Editing {
	/** `model` for the unnamed one, `model:name` for the others, as a template binds them. */
	readonly name: string
	readonly type: string
	readonly default?: string
}

/** A snippet or an event with the names of its parameters: `item(item, current)`, `close`. */
export interface SourceMember {
	readonly name: string
	/** The JSDoc, in Spanish. */
	readonly description?: string
	readonly params: readonly string[]
}

export interface SourceComponent extends ComponentStyles {
	/** The entry that registers it, when it is not the main one. */
	readonly module?: string
	/** How it is used, the JSDoc of the type of its props, in Spanish and Markdown: a paragraph per blank line. */
	readonly notes?: string
	readonly props: readonly SourceProp[]
	/** Whether the other attributes reach the root element. */
	readonly attributes: boolean
	readonly models: readonly SourceModel[]
	readonly snippets: readonly SourceMember[]
	readonly events: readonly SourceMember[]
	/** The fields of the objects that the props take: `items.badge`. */
	readonly fields: readonly string[]
	/** The variants of its recipe without a declaration of their own, so without JSDoc. */
	readonly undeclared: readonly string[]
}

/** The folders of components of each entry of the package that registers them; the main one has no name. */
const componentFolders: ReadonlyArray<{ readonly folder: string; readonly module?: string }> = [{ folder: 'src/app/components' }, { folder: 'src/editor/components', module: '@meekojs/ui/editor' }]

interface ComponentFile {
	readonly name: string
	readonly path: string
	readonly module?: string
}

/**
 * The file of each public component, by name, as the module of UI names them: `Page/Index.meeko` is `UIPage` and
 * `Layout/Default/Index.meeko` is `UILayoutDefault` (see src/component-names.ts).
 */
export function componentFiles(): ComponentFile[] {
	return componentFolders
		.flatMap(({ folder, module }) =>
			(readdirSync(`${root}/${folder}`, { recursive: true }) as string[])
				.map((entry) => entry.replaceAll('\\', '/').split('/'))
				.filter((parts) => parts.at(-1) === 'Index.meeko' && parts.length > 1 && !parts.includes('internal'))
				.map((parts) => ({ name: `UI${parts.slice(0, -1).join('')}`, path: `${root}/${folder}/${parts.join('/')}`, ...(module ? { module } : {}) })),
		)
		.sort((left, right) => (left.name < right.name ? -1 : 1))
}

/** The `<script lang="ts">` of a component, which the program loads as `Index.meeko.ts` beside it. */
const componentScript = (path: string): string => /<script\b[^>]*lang="ts"[^>]*>([\s\S]*?)<\/script>/.exec(readFileSync(path, 'utf8'))?.[1] ?? ''

/** The calls of a macro in the script of a component. */
function macroCalls(source: ts.SourceFile, macro: string): ts.CallExpression[] {
	const calls: ts.CallExpression[] = []
	const visit = (node: ts.Node): void => {
		if (ts.isCallExpression(node) && node.expression.getText() === macro) calls.push(node)
		ts.forEachChild(node, visit)
	}
	visit(source)
	return calls
}

/** A default as the reader writes it: a string without quotes and without `as`. */
const literalText = (node: ts.Expression): string => (ts.isStringLiteral(node) ? node.text : node.getText().replace(/\s+as\s+.*$/, ''))

/**
 * The defaults that a component gives its props: in the destructuring, `const { a = 'x' } = defineProps<…>()`, or in the
 * argument, `defineProps<…>({ a: 'x' })`. A constant gives its literal value, and is left out if it has none.
 */
function propDefaults(checker: ts.TypeChecker, source: ts.SourceFile): Map<string, string> {
	const defaults = new Map<string, string>()
	const add = (name: string, value: ts.Expression): void => {
		if (!ts.isIdentifier(value)) return void defaults.set(name, ts.isStringLiteral(value) ? value.text : value.getText())
		const literal = literalValue(checker, checker.getTypeAtLocation(value))
		if (literal !== undefined) defaults.set(name, String(literal))
	}
	for (const {
		arguments: [argument],
		parent,
	} of macroCalls(source, 'defineProps')) {
		if (argument && ts.isObjectLiteralExpression(argument)) for (const property of argument.properties) if (ts.isPropertyAssignment(property)) add(property.name.getText(), property.initializer)
		if (ts.isVariableDeclaration(parent) && ts.isObjectBindingPattern(parent.name)) for (const element of parent.name.elements) if (element.initializer) add((element.propertyName ?? element.name).getText(), element.initializer)
	}
	return defaults
}

/**
 * The ways a JSDoc states a default, each capturing the value: `` `"md"` por defecto ``, `` `"full"` (un círculo) por
 * defecto ``, `` `md` (por defecto) ``, `` (`inline`, por defecto) ``, `0 por defecto` and `` Por defecto, `1`. ``
 */
const statedDefaults: readonly RegExp[] = [
	/`("[^"`]*"|[\w-]+)`(?:\s*\([^()]*\))?\s+por defecto\b/i,
	/`("[^"`]*"|[\w-]+)`\s*\((?:[^()]*,\s*)?por defecto\b/i,
	/`("[^"`]*"|[\w-]+)`,\s+por defecto\)/i,
	/(?:^|\s)(\d+) por defecto\b/i,
	/por defecto, `(\d+|true|false)`(?=\.|$)/i,
]

/** A default that only holds with another prop, `` con `mode="hint"`, `"tooltip"` por defecto ``, is not the default. */
const conditional = /\bcon `[\w-]+="[^"`]*"`,\s*$/i

/** A value as a default, if the control of the prop can take it. */
function fitting(value: string | undefined, { control, options }: Editing): string | undefined {
	if (value === undefined) return undefined
	if (control === 'select') return options?.some((option) => String(option) === value) ? value : undefined
	if (control === 'boolean') return value === 'true' || value === 'false' ? value : undefined
	return value
}

/**
 * The default that the JSDoc of a prop states for a component: an option of a `select`, `true` or `false` for a
 * boolean, a number or a quoted text otherwise. The earliest statement wins: `0 por defecto y 300 con…` is `0`. A text
 * that two components share may give one to each: `` 4 en `<UISelect>` y 0 en `<UICombobox>` ``.
 */
export function describedDefault(description: string, editing: Editing, component: string): string | undefined {
	const own = new RegExp(`(\\d+) en \`<${component}>\``).exec(description)?.[1]
	if (own !== undefined) return fitting(own, editing)
	const stated = statedDefaults
		.map((pattern) => pattern.exec(description))
		.filter((match) => match !== null)
		.filter((match) => !conditional.test(description.slice(0, match.index)))
		.sort((left, right) => left.index - right.index)[0]?.[1]
	if (stated === undefined) return undefined
	if (stated.startsWith('"')) return fitting(stated.slice(1, -1), editing)
	// Without quotes, a word is a value only where the control lists its values: elsewhere it names something else.
	return editing.control === 'select' || editing.control === 'boolean' || /^\d+$/.test(stated) ? fitting(stated, editing) : undefined
}

/** The `defaultVariants` of a recipe, `const x = defineTheme({ … })`, with those of the recipes it extends or spreads. */
function variantDefaults(checker: ts.TypeChecker, recipe: ts.Node): Map<string, string> {
	let symbol = checker.getSymbolAtLocation(recipe)
	if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
	const declaration = symbol?.valueDeclaration
	const initializer = declaration && ts.isVariableDeclaration(declaration) ? declaration.initializer : undefined
	const argument = initializer && ts.isCallExpression(initializer) ? initializer.arguments[0] : undefined
	if (!argument || !ts.isObjectLiteralExpression(argument)) return new Map()
	const property = (name: string): ts.Expression | undefined => argument.properties.filter(ts.isPropertyAssignment).find((entry) => entry.name.getText() === name)?.initializer
	const extended = property('extend')
	const defaults = extended ? variantDefaults(checker, extended) : new Map<string, string>()
	const own = property('defaultVariants')
	if (!own || !ts.isObjectLiteralExpression(own)) return defaults
	for (const entry of own.properties) {
		if (ts.isSpreadAssignment(entry) && ts.isPropertyAccessExpression(entry.expression)) for (const [name, value] of variantDefaults(checker, entry.expression.expression)) defaults.set(name, value)
		else if (ts.isPropertyAssignment(entry)) defaults.set(entry.name.getText(), literalText(entry.initializer))
	}
	return defaults
}

/** The defaults of the shared props, the third argument of `look(props, defaults, { variant: 'soft' })`; the first call that has a prop gives its default. */
function lookDefaults(source: ts.SourceFile): Map<string, string> {
	const defaults = new Map<string, string>()
	for (const {
		arguments: [, , base],
	} of macroCalls(source, 'look')) {
		if (!base || !ts.isObjectLiteralExpression(base)) continue
		for (const property of base.properties) {
			if (!ts.isPropertyAssignment(property)) continue
			const name = property.name.getText()
			if (!defaults.has(name) && property.initializer.getText() !== 'undefined') defaults.set(name, literalText(property.initializer))
		}
	}
	return defaults
}

/** Whether a component still paints with its recipe: then its variants and their defaults come from `theme.ts`. */
const usesRecipe = (source: ts.SourceFile): boolean => source.statements.some((statement) => ts.isImportDeclaration(statement) && (statement.moduleSpecifier as ts.StringLiteral).text === './theme')

/** The defaults of the recipes whose variants `theme.ts` publishes as `…ThemeProps = ThemeVariants<typeof x>`. */
function recipeDefaults(checker: ts.TypeChecker, themeProps: readonly ts.Symbol[]): Map<string, string> {
	return new Map(
		themeProps
			.flatMap((symbol) => symbol.getDeclarations() ?? [])
			.flatMap((declaration) => (ts.isTypeAliasDeclaration(declaration) && ts.isTypeReferenceNode(declaration.type) ? (declaration.type.typeArguments ?? []) : []))
			.flatMap((argument) => (ts.isTypeQueryNode(argument) ? [...variantDefaults(checker, argument.exprName)] : [])),
	)
}

/** The models of a component, `defineModel<T>(name?, { default })`. */
function componentModels(checker: ts.TypeChecker, source: ts.SourceFile): SourceModel[] {
	return macroCalls(source, 'defineModel').map(({ arguments: args, typeArguments }) => {
		const name = args.find(ts.isStringLiteral)?.text
		const initial = args
			.find(ts.isObjectLiteralExpression)
			?.properties.filter(ts.isPropertyAssignment)
			.find((property) => property.name.getText() === 'default')?.initializer
		const type = typeArguments?.[0]
		return {
			name: name === undefined ? 'model' : `model:${name}`,
			type: type?.getText() ?? 'unknown',
			...(initial ? { default: literalText(initial) } : {}),
			...(type ? editing(checker, checker.getTypeFromTypeNode(type), type) : { control: 'none' as const }),
		}
	})
}

/** The name an index signature gives its members: `panel-<id>` for `[id: \`panel-${string}\`]`, `<key>` for any other key. */
function indexName(index: ts.IndexInfo): string {
	if (!(index.keyType.flags & ts.TypeFlags.TemplateLiteral)) return '<key>'
	const parameter = index.declaration?.parameters[0]?.name.getText() ?? 'key'
	return (index.keyType as ts.TemplateLiteralType).texts.join(`<${parameter}>`)
}

/** A text whose lines were cut to fit: a paragraph on each line, with a blank one between them, and the items of a list apart. */
const paragraphs = (text: string): string =>
	text
		.trim()
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.replace(/\s*\n\s*(?![-*] |\d+\. )/g, ' '))
		.join('\n\n')

/** A text of the JSDoc with the name of each `{@link Name}` as code: outside the sources there is nothing to link to. */
const withoutLinks = (text: string): string => text.replace(/\{@link\s+([^}\s|]+)[^}]*\}/g, '`$1`')

/** The JSDoc of a node, as one line; nothing without it. */
function described(node: ts.Node | undefined): { description?: string } {
	const text = node && (ts.isMappedTypeNode(node) ? mappedComment(node) : ts.getTextOfJSDocComment(ts.getJSDocCommentsAndTags(node).find(ts.isJSDoc)?.comment))
	const line = text && withoutLinks(text).replace(/\s+/g, ' ').trim()
	return line ? { description: line } : {}
}

/** The JSDoc before the key of a mapped type, which TypeScript gives to no node. */
function mappedComment(node: ts.MappedTypeNode): string | undefined {
	const source = node.getSourceFile().text
	const range = ts.getLeadingCommentRanges(source, node.getStart() + 1)?.at(-1)
	const comment = range && source.slice(range.pos, range.end)
	return comment?.startsWith('/**') ? comment.slice(3, -2).replace(/^\s*\*/gm, '') : undefined
}

/** The parameters of a member written as a tuple: `[item: Item, current: boolean]`. */
const writtenParams = (node: ts.TypeNode | undefined): string[] => (node && ts.isTupleTypeNode(node) ? node.elements.map((element) => (ts.isNamedTupleMember(element) ? element.name.text : element.getText())) : [])

/** The members of a type written in place, also as an intersection or one per key (`cell-<key>`); `undefined` for a named type. */
function writtenMembers(node: ts.TypeNode): SourceMember[] | undefined {
	if (ts.isTypeLiteralNode(node)) return node.members.filter(ts.isPropertySignature).map((member) => ({ name: member.name.getText(), ...described(member), params: writtenParams(member.type) }))
	if (ts.isIntersectionTypeNode(node)) {
		const parts = node.types.map(writtenMembers)
		return parts.every((part) => part !== undefined) ? parts.flat() : undefined
	}
	if (ts.isMappedTypeNode(node)) {
		const pattern = node.nameType
			?.getText()
			.replace(/^`|`$/g, '')
			.replace(/\$\{\w+\}/g, '<key>')
		return [{ name: pattern ?? '<key>', ...described(node), params: writtenParams(node.type) }]
	}
	return undefined
}

/** The members of the type that `defineSnippets<…>()` or `defineEmits<…>()` receives, written in place or resolved by the checker (`TooltipSnippets`). */
function componentMembers(checker: ts.TypeChecker, source: ts.SourceFile, macro: string): SourceMember[] {
	const argument = macroCalls(source, macro)[0]?.typeArguments?.[0]
	if (!argument) return []
	const written = writtenMembers(argument)
	if (written) return written
	const tupleParams = (type: ts.Type): string[] => {
		const tuple = checker.getNonNullableType(type)
		const labels = checker.isTupleType(tuple) ? (tuple as ts.TupleTypeReference).target.labeledElementDeclarations : undefined
		return (labels ?? []).flatMap((label) => (label ? [label.name.getText()] : []))
	}
	const type = checker.getTypeFromTypeNode(argument)
	return [
		...checker.getPropertiesOfType(type).map((property) => ({ name: property.name, ...described(property.getDeclarations()?.[0]), params: tupleParams(checker.getTypeOfSymbol(property)) })),
		...checker.getIndexInfosOfType(type).map((index) => ({ name: indexName(index), ...described(index.declaration), params: tupleParams(index.type) })),
	]
}

/** The most keys of an object that {@link arrayShape} names before it cuts with `…`. */
const maxShapeKeys = 6

const isCallable = (checker: ts.TypeChecker, type: ts.Type): boolean => checker.getSignaturesOfType(type, ts.SignatureKind.Call).length > 0

/** The short shape of an array of objects; `undefined` for a union or generic element, an array of primitives or a function. */
function arrayShape(checker: ts.TypeChecker, type: ts.Type): string | undefined {
	const array = checker.getNonNullableType(type)
	if (!checker.isArrayType(array)) return undefined
	const element = checker.getTypeArguments(array as ts.TypeReference)[0]
	if (!element || element.isUnion() || !(element.flags & ts.TypeFlags.Object) || isCallable(checker, element)) return undefined
	const keys = checker.getPropertiesOfType(element)
	if (!keys.length) return undefined
	const named = keys.slice(0, maxShapeKeys).map((key) => (key.flags & ts.SymbolFlags.Optional ? `${key.name}?` : key.name))
	return `{${named.join(', ')}${keys.length > maxShapeKeys ? ', …' : ''}}[]`
}

/** Whether a declaration is in the sources of this package. */
const isOwn = (declaration: ts.Declaration): boolean => declaration.getSourceFile().fileName.startsWith(`${root}/src/`)

/** The most objects inside objects that {@link propFields} follows from a prop: `groups.items.badge`. */
const maxFieldDepth = 3

/**
 * The fields that the sources declare for the object, or the array of objects, that a prop takes, also those of only
 * some of the alternatives of a union. A type inside itself, such as a tree of items, is followed once.
 */
function propFields(checker: ts.TypeChecker, type: ts.Type, path: string, outer: readonly ts.Symbol[] = []): string[] {
	const alternatives = (value: ts.Type): ts.Type[] => {
		const present = checker.getNonNullableType(value)
		if (present.isUnion()) return present.types.flatMap(alternatives)
		return checker.isArrayType(present) ? alternatives(checker.getTypeArguments(present as ts.TypeReference)[0]!) : [present]
	}
	const fields = alternatives(type)
		.filter((object) => object.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection) && !isCallable(checker, object))
		.flatMap((object) => checker.getPropertiesOfType(object))
		.filter((property) => !outer.includes(property) && property.getDeclarations()?.some((declaration) => isOwn(declaration) && ts.isPropertySignature(declaration)))
		.flatMap((property) => {
			const name = `${path}.${property.name}`
			return [name, ...(outer.length + 1 < maxFieldDepth ? propFields(checker, checker.getTypeOfSymbol(property), name, [...outer, property]) : [])]
		})
	return [...new Set(fields)]
}

/** The literals that a type writes, as JSON and in the order of its source, also those of the types that it names. */
function writtenLiterals(checker: ts.TypeChecker, node: ts.Node | undefined, seen: ReadonlySet<ts.Node> = new Set()): string[] {
	if (!node || seen.has(node)) return []
	const inside = new Set([...seen, node])
	if (ts.isLiteralTypeNode(node)) return [ts.isStringLiteral(node.literal) ? JSON.stringify(node.literal.text) : node.literal.getText()]
	if (ts.isTypeReferenceNode(node)) {
		const symbol = checker.getSymbolAtLocation(node.typeName)
		const named = symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
		const alias = named?.getDeclarations()?.find(ts.isTypeAliasDeclaration)
		return [...writtenLiterals(checker, alias?.type, inside), ...(node.typeArguments ?? []).flatMap((argument) => writtenLiterals(checker, argument, inside))]
	}
	if (ts.isUnionTypeNode(node) || ts.isIntersectionTypeNode(node)) return node.types.flatMap((type) => writtenLiterals(checker, type, inside))
	if (ts.isParenthesizedTypeNode(node)) return writtenLiterals(checker, node.type, inside)
	// `(typeof sizes)[number]`: the elements of the constant.
	const list = ts.isIndexedAccessTypeNode(node) ? checker.getTypeFromTypeNode(node.objectType) : undefined
	return list && checker.isTupleType(list) ? checker.getTypeArguments(list as ts.TypeReference).map((element) => JSON.stringify(literalValue(checker, element))) : []
}

/**
 * Puts the literals of a union in the order in which the sources write them. TypeScript lists them by when it first saw
 * each one, so a literal of another component would move those of this one. The literals that a type computes go last.
 */
function inWrittenOrder(checker: ts.TypeChecker, types: readonly ts.Type[], written: ts.TypeNode | undefined): readonly ts.Type[] {
	if (!written) return types
	const literals = writtenLiterals(checker, written)
	const ranked = types.map((type) => {
		const name = JSON.stringify(literalValue(checker, type)) ?? ''
		const index = literals.indexOf(name)
		return { type, name, rank: index < 0 ? literals.length : index }
	})
	return ranked.sort((left, right) => left.rank - right.rank || left.name.localeCompare(right.name, 'en', { numeric: true })).map(({ type }) => type)
}

/** The type that the declaration of a prop writes. */
const writtenType = (declaration: ts.Declaration): ts.TypeNode | undefined => (ts.isPropertySignature(declaration) ? declaration.type : undefined)

/** The alternatives of a type, without the `undefined` of an optional one. */
const definedTypes = (type: ts.Type): ts.Type[] => (type.isUnion() ? type.types : [type]).filter((member) => !(member.flags & ts.TypeFlags.Undefined))

/**
 * A type as a table writes it: a union of literals spelled out (`docs | dashboard | landing`), and any other type as
 * its declaration writes it (`UIBrand`, `readonly UINavigationLink[]`), without the `undefined` of an optional prop.
 */
function typeText(checker: ts.TypeChecker, type: ts.Type, declaration: ts.Declaration): string {
	const members = inWrittenOrder(checker, definedTypes(type), writtenType(declaration))
	if (members.length && members.every((member) => member.isStringLiteral())) return members.map(({ value }) => value).join(' | ')
	if (members.length && members.every((member) => member.flags & ts.TypeFlags.BooleanLiteral)) return 'boolean'
	const written = ts.isPropertySignature(declaration) ? declaration.type?.getText().replace(/\s*\|\s*undefined$/, '') : undefined
	return written ?? members.map((member) => checker.typeToString(member, undefined, ts.TypeFormatFlags.NoTruncation)).join(' | ')
}

/** Whether a declaration only says that the prop cannot be given: `size?: never`. */
const forbidsProp = (declaration: ts.Declaration): boolean => ts.isPropertySignature(declaration) && /^(?:never|undefined)$/.test(declaration.type?.getText() ?? '')

/** The value of a literal type; `undefined` for any other type. */
function literalValue(checker: ts.TypeChecker, type: ts.Type): boolean | number | string | undefined {
	if (type.isStringLiteral() || type.isNumberLiteral()) return type.value
	return type.flags & ts.TypeFlags.BooleanLiteral ? checker.typeToString(type) === 'true' : undefined
}

/** `string`, or the `string & {}` that keeps the literals of a union in the suggestions of the editor. */
const isText = (type: ts.Type): boolean => Boolean(type.flags & ts.TypeFlags.String) || (type.isIntersection() && type.types.some(isText))

/**
 * The control of a type. One that takes any text, number or boolean gets that control even if it also takes something
 * else (`string | UIBrand`): what the control writes is always valid. A single literal has nothing to choose, and a
 * literal among types with no control would hide the rest: both are `none`.
 */
export function editing(checker: ts.TypeChecker, type: ts.Type, written?: ts.TypeNode): Editing {
	// A type parameter takes what its constraint does: `Multiple extends boolean` is a check box.
	const alternatives = definedTypes(type)
		.flatMap((member) => (member.isTypeParameter() ? definedTypes(checker.getBaseConstraintOfType(member) ?? member) : [member]))
		.filter((member) => !(member.flags & ts.TypeFlags.Null))
	const members = inWrittenOrder(checker, alternatives, written)
	const values = members.map((member) => literalValue(checker, member))
	const options = values.filter((value) => value !== undefined)
	const isBoolean = options.includes(true) && options.includes(false)
	if (options.length > 1 && options.length === members.length) return isBoolean && options.length === 2 ? { control: 'boolean' } : { control: 'select', options }
	if (members.some(isText)) return { control: 'text' }
	if (members.some((member) => member.flags & ts.TypeFlags.Number)) return { control: 'number' }
	return { control: isBoolean ? 'boolean' : 'none' }
}

/** The TypeScript program of the sources, with the script of each component as a file beside it: its imports resolve as in the editor. */
function createSourceProgram(files: readonly ComponentFile[]): ts.Program {
	const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(`${root}/tsconfig.json`, ts.sys.readFile).config, ts.sys, root)
	const scripts = new Map(files.map(({ path }) => [`${path}.ts`, componentScript(path)]))
	const host = ts.createCompilerHost({ ...options, noEmit: true })
	const { fileExists, getSourceFile, readFile } = host
	host.fileExists = (name) => scripts.has(name) || fileExists.call(host, name)
	host.readFile = (name) => scripts.get(name) ?? readFile.call(host, name)
	host.getSourceFile = (name, language, ...rest) => (scripts.has(name) ? ts.createSourceFile(name, scripts.get(name)!, language, true, ts.ScriptKind.TS) : getSourceFile.call(host, name, language, ...rest))
	const typeFiles = files.flatMap(({ path }) => ['types.ts', 'theme.ts'].map((name) => path.replace(/Index\.meeko$/, name))).filter((file) => existsSync(file))
	return ts.createProgram([`${root}/src/runtime.ts`, ...typeFiles, ...scripts.keys()], { ...options, noEmit: true }, host)
}

/** The API of every public component, by name. */
export function readComponents(): Record<string, SourceComponent> {
	const files = componentFiles()
	const program = createSourceProgram(files)
	const checker = program.getTypeChecker()
	const exportsOf = (file: string): Map<string, ts.Symbol> => {
		const source = program.getSourceFile(file)
		const module = source && checker.getSymbolAtLocation(source)
		return new Map(module ? checker.getExportsOfModule(module).map((symbol) => [symbol.name, symbol]) : [])
	}
	const runtime = exportsOf(`${root}/src/runtime.ts`)
	const components = files.map(({ name, path, module }) => {
		const beside = (file: string): Map<string, ts.Symbol> => exportsOf(path.replace(/Index\.meeko$/, file))
		// The props type lives in the types.ts beside the component, even if the runtime entry does not export it, or comes from that entry.
		const symbol = beside('types.ts').get(`${name}Props`) ?? runtime.get(`${name}Props`)
		if (!symbol) throw new Error(`${name}: neither its types.ts nor @meekojs/ui/runtime export ${name}Props`)
		const type = checker.getDeclaredTypeOfSymbol(symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol)
		const script = program.getSourceFile(`${path}.ts`)!
		const defaults = propDefaults(checker, script)
		const themeProps = usesRecipe(script) ? [...beside('theme.ts').values()].filter((exported) => exported.name.endsWith('ThemeProps')) : []
		const variants = new Set(themeProps.flatMap((exported) => checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(exported)).map((variant) => variant.name)))
		const look = new Map([...recipeDefaults(checker, themeProps), ...lookDefaults(script)])
		const props: SourceProp[] = []
		const undeclared: string[] = []
		const objects: Array<{ readonly name: string; readonly type: ts.Type }> = []
		let slots: string[] = []
		let attributes = false
		for (const property of checker.getPropertiesOfType(type)) {
			const declarations = property.getDeclarations()?.filter(isOwn) ?? []
			// The alternatives of a union that forbid a prop declare it as `never`: the one that takes it says its type.
			const declaration = declarations.find((own) => !forbidsProp(own)) ?? declarations[0]
			if (!declaration) {
				if (variants.has(property.name)) undeclared.push(property.name)
				else attributes = true
				continue
			}
			const propertyType = checker.getTypeOfSymbol(property)
			if (property.name === 'ui') {
				slots = checker.getPropertiesOfType(checker.getNonNullableType(propertyType)).map((slot) => slot.name)
				continue
			}
			const description = withoutLinks(ts.displayPartsToString(property.getDocumentationComment(checker)))
				.replace(/\s+/g, ' ')
				.trim()
			const edited = editing(checker, propertyType, writtenType(declaration))
			const value = defaults.get(property.name) ?? describedDefault(description, edited, name) ?? fitting(look.get(property.name), edited)
			const shape = arrayShape(checker, propertyType)
			objects.push({ name: property.name, type: propertyType })
			props.push({
				name: property.name,
				type: typeText(checker, propertyType, declaration),
				description,
				...(value === undefined ? {} : { default: value }),
				// Only if every alternative of a union asks for it: `aria-label` of <UIButton> is required in an icon button alone.
				required: (type.isUnion() ? type.types : [type]).every((member) => {
					const own = checker.getPropertyOfType(member, property.name)
					return own !== undefined && !(own.flags & ts.SymbolFlags.Optional)
				}),
				...edited,
				...(shape ? { shape } : {}),
			})
		}
		const notes = paragraphs(withoutLinks(ts.displayPartsToString(symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol).getDocumentationComment(checker) : symbol.getDocumentationComment(checker))))
		const component = {
			...(module ? { module } : {}),
			...(notes ? { notes } : {}),
			props,
			...componentStyles(name, path, slots),
			attributes,
			models: componentModels(checker, script),
			snippets: componentMembers(checker, script, 'defineSnippets'),
			events: componentMembers(checker, script, 'defineEmits'),
			undeclared,
		}
		return { name, objects, component }
	})
	// After every component: resolving the types of the fields would change the order in which TypeScript lists some props.
	return Object.fromEntries(components.map(({ name, objects, component }) => [name, { ...component, fields: objects.flatMap((object) => propFields(checker, object.type, object.name)) }]))
}
