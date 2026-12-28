/**
 * Brings the pieces from the lab, the app where they are designed: `bun run from-lab ../design`. Run `meeko check` there
 * first, which writes the table of what is imported by itself.
 *
 * A package cannot count on that, nor on names that an app may also have. So what is used is imported, each class starts
 * with `ui-`, the layers go inside one called `ui`, and the icons are those that the package draws. What only the package has, such as its module, is not touched.
 */
import ts from '@typescript/typescript6'
import { cpSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const target = fileURLToPath(new URL('..', import.meta.url))
const root = resolve(target, process.argv[2] ?? '../design')

/** The pieces that an app can use. The others are only parts of them. */
const PUBLIC = new Set(`Accordion AccordionItem Alert App AutoField Avatar Badge Breadcrumb Button Calendar Card Chart Checkbox CheckboxGroup CodeBlock Combobox CommandPalette Composer CopyButton CountrySelect DateInput DescriptionList Diff Drawer Empty Field FileInput FileList Flag Footer Form FormErrors Input InputOTP Item ItemList LeaveGuard LocaleSwitcher Menu MenuItem Message MessageList Modal NavList NavTabs Navbar NumberInput Page PageHeader Pagination PhoneInput Popover Progress Prose RadioGroup ReorderGrip SearchInput Section SegmentedControl Select Sidebar Skeleton Slider Sparkline Spinner SplitView Stat Steps Submenu Table TableOfContents Tabs Textarea Theme TimeInput`.split(' ').map((name) => `UI${name}`))

/** What is only of the lab. */
const isOfLab = (path: string) => /(?:^|\/)(?:lab|useLab)[A-Z.]?[^/]*$/.test(path) || /^shared\/utils\/(?:clients|orders|products|sales)\.ts$/.test(path)

/** The tag of the icons of the package. As `UIIcon`, the module of the icons of an app would look for them among its own. */
const ICON = 'Icon'
const ICON_FILE = 'src/app/components/internal/Icon.meeko'

/** Where the package asks for the components of the app. */
const REGISTRY_FILE = 'src/app/utils/resolveComponent.ts'

/** What a page of an app uses without importing it: the module of the package says so. */
const COMPOSABLES = new Set(/const composables = (\[.*\])/.exec(readFileSync(join(target, 'src/module/ui.ts'), 'utf8'))![1]!.match(/\w+/g))

/** The classes of others: of an icon, or of who colors a code or writes a Markdown. */
const FOREIGN = new Set(['contains-task-list', 'footnotes', 'meeko-icon', 'shiki', 'task-list-item'])

const read = (path: string) => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n')

/** What only the package has, and is written there. */
const own = new Set([ICON_FILE, REGISTRY_FILE, 'src/app/utils/appIcons.ts'])

const filesIn = (folder: string, ending: string) =>
	readdirSync(join(root, folder), { encoding: 'utf8', recursive: true })
		.map((file) => posix.join(folder, file.replaceAll('\\', '/')))
		.filter((file) => file.endsWith(ending))
		.toSorted()

/** Where each file goes, from the root of the package. */
const moved = new Map<string, string>()

for (const file of filesIn('app/components', '.meeko')) {
	const name = posix.basename(file, '.meeko')
	if (name.startsWith('UI')) moved.set(file, `src/app/components/${PUBLIC.has(name) ? '' : 'internal/'}${name}.meeko`)
}
for (const folder of ['composables', 'messages', 'types', 'utils']) for (const file of filesIn(`app/${folder}`, '.ts')) if (!isOfLab(file)) moved.set(file, `src/${file}`)
for (const file of filesIn('shared/utils', '.ts')) if (!isOfLab(file)) moved.set(file, file.replace('shared/', 'src/app/'))

interface Source {
	/** From the root of the lab, or the name of a package. */
	from: string
	/** `*` is the whole module, as a component is imported. */
	name: string
	type: boolean
}

/** What each name that is not imported means. */
const known = new Map<string, Source>()
{
	const table = read('.meeko/types/autoimports/client.d.ts')
	const base = '.meeko/types/autoimports'
	const place = (specifier: string) => (specifier.startsWith('.') ? posix.join(base, specifier).replace(/\.js$/, '.ts') : specifier)
	const spaces = new Map([...table.matchAll(/^import \* as (\w+) from "(.+)";$/gm)].map(([, name, from]) => [name!, place(from!)]))
	for (const [, name, from, member] of table.matchAll(/^ {2}const (\w+): typeof import\("(.+?)"\)(?:\["(\w+)"\])?;$/gm)) known.set(name!, { from: place(from!), name: member ?? '*', type: false })
	for (const [, name, space, member] of table.matchAll(/^ {2}export import (\w+) = (\w+)\.(\w+);$/gm)) if (!known.has(name!)) known.set(name!, { from: spaces.get(space!)!, name: member!, type: true })
	for (const [, name, from] of table.matchAll(/^ {2}type (\w+)(?:<.*>)? = import\("([^"]+)"\)/gm)) known.set(name!, { from: from!, name: name!, type: true })
	// The names of the components are those of each app: its registry gives them, and the module of the package brings it.
	known.set('resolveComponent', { from: REGISTRY_FILE, name: 'resolveComponent', type: false })
	known.set(ICON, { from: ICON_FILE, name: '*', type: false })
}

const styles = ['tokens', 'components', 'utilities'].flatMap((folder) => filesIn(`app/styles/${folder}`, '.css'))
const withoutComments = (css: string) => css.replaceAll(/\/\*[\s\S]*?\*\//g, '')
const classes = new Set(styles.flatMap((file) => [...withoutComments(read(file)).matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name!)).filter((name) => !FOREIGN.has(name)))
const keyframes = styles.flatMap((file) => [...read(file).matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name!))

const ownClasses = (text: string) => text.replaceAll(/[^\s]+/g, (name) => (classes.has(name) ? `ui-${name}` : name))

/** In a code, `dataset.sidebar` is not a class. */
const ownSelector = (text: string, before = '') => text.replaceAll(new RegExp(`${before}\\.([a-z][\\w-]*)`, 'g'), (whole, name: string) => (classes.has(name) ? `.ui-${name}` : whole))

const styleOf = (css: string) =>
	css
		.split(/(\/\*[\s\S]*?\*\/)/)
		.map((part, place) => {
			if (place % 2) return part
			const named = keyframes.reduce((text, name) => text.replaceAll(new RegExp(`(?<![.\\w-])${name}(?![\\w-])`, 'g'), `ui-${name}`), ownSelector(part))
			return named.replaceAll(/@layer (reset|tokens|themes|base|components|utilities) \{/g, '@layer ui.$1 {')
		})
		.join('')

type Edit = [start: number, end: number, text: string]

const apply = (text: string, edits: Edit[]) => edits.toSorted((a, b) => b[0] - a[0]).reduce((result, [start, end, by]) => result.slice(0, start) + by + result.slice(end), text)

const report: string[] = []

/** The names that a code uses and does not declare, and the changes in what it says. */
const readCode = (code: string, where: string, { classNames = false } = {}) => {
	const source = ts.createSourceFile('code.ts', code, ts.ScriptTarget.Latest, true)
	const used = new Set<string>()
	const declared = new Set<string>()
	const edits: Edit[] = []
	const isCompared = (node: ts.Node) => ts.isBinaryExpression(node.parent) && /^[!=]==?$/.test(node.parent.operatorToken.getText())
	const visit = (node: ts.Node): void => {
		if (ts.isIdentifier(node)) {
			const { parent } = node
			const isName = 'name' in parent && parent.name === node
			if (isName && !ts.isPropertyAccessExpression(parent) && !ts.isPropertyAssignment(parent) && !ts.isPropertySignature(parent) && !ts.isNamedTupleMember(parent) && !ts.isShorthandPropertyAssignment(parent)) declared.add(node.text)
			const isKey = (isName && !ts.isShorthandPropertyAssignment(parent)) || (ts.isBindingElement(parent) && parent.propertyName === node) || (ts.isQualifiedName(parent) && parent.right === node)
			if (!isKey) used.add(node.text)
		}
		if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
			const start = node.getStart(source) + 1
			const end = node.end - (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? 2 : 1)
			const text = code.slice(start, end)
			const tokens = text.split(/\s+/).filter(Boolean)
			const isList = classNames ? !isCompared(node) : tokens.length > 0 && tokens.every((name) => classes.has(name) && name.includes('-'))
			const next = isList ? ownClasses(text) : /\.[a-z]/.test(text) && !ts.isImportDeclaration(node.parent) ? ownSelector(text, String.raw`(?<!\w)`) : text
			if (next !== text) {
				edits.push([start, end, next])
				if (!classNames) report.push(`${where}: ${text} → ${next}`)
			}
		}
		ts.forEachChild(node, visit)
	}
	visit(source)
	return { declared, edits, source, used }
}

/** In the template, what is code and not text: the content of `{ }`, and the attributes that take an expression. */
const readTemplate = (template: string, where: string, inApp = false) => {
	const used = new Set<string>()
	const declared = new Set<string>()
	const edits: Edit[] = []
	const code = (start: number, text: string, classNames = false) => {
		// Between parentheses, so an object is not taken for a block.
		const found = readCode(`(${text})`, where, { classNames })
		for (const name of found.used) used.add(name)
		for (const [from, to, by] of found.edits) edits.push([start + from - 1, start + to - 1, by])
	}
	const plain = template.replaceAll(/<!--[\s\S]*?-->/g, (comment) => ' '.repeat(comment.length))
	let place = 0
	while (place < plain.length) {
		const char = plain[place]!
		if (char === '{') {
			let depth = 0
			let end = place
			do {
				if (plain[end] === '{') depth++
				else if (plain[end] === '}') depth--
				end++
			} while (depth)
			code(place + 1, plain.slice(place + 1, end - 1))
			place = end
		} else if (char === '<' && /[a-z]/i.test(plain[place + 1] ?? '')) {
			const [, tag = ''] = /^<([\w-]+)/.exec(plain.slice(place, place + 80)) ?? []
			const isIcon = tag === 'UIIcon' && !inApp
			if (isIcon) edits.push([place + 1, place + 1 + tag.length, ICON])
			if (/^[A-Z]/.test(tag)) used.add(isIcon ? ICON : tag)
			place += tag.length + 1
			while (plain[place] !== '>') {
				const attribute = /^\s*([^\s=>/]+)(?:="([^"]*)")?/.exec(plain.slice(place))
				if (!attribute) {
					// The slash of `<UIIcon />`.
					place += /^\s*\//.test(plain.slice(place)) ? plain.slice(place).indexOf('/') + 1 : 1
					continue
				}
				const [whole, name = '', value] = attribute
				const start = place + whole.length - (value?.length ?? 0) - 1
				if (value !== undefined) {
					if (/^(?:class|\w+Class)$/.test(name)) edits.push([start, start + value.length, ownClasses(value)])
					else if (name === 'each:as' || name === 'each:index' || name === 'params') for (const [word] of value.matchAll(/\w+/g)) declared.add(word)
					else if (name === 'is' && !inApp) {
						// Of what is chosen at that moment, a piece is what was imported and not its name.
						const pieces = [...value.matchAll(/'(UI\w+|MeekoLink)'/g)]
						for (const piece of pieces) {
							if (piece[1] === 'MeekoLink') continue
							used.add(piece[1]!)
							edits.push([start + piece.index, start + piece.index + piece[0].length, piece[1]!])
						}
						if (!pieces.length) code(start, value)
						else for (const name of readCode(`(${value})`, where).used) used.add(name)
					} else if (/^(?:bind|args|html|if|else-if|model|snippet|each:|bind:|on:|model:|class:|is$|style:|key$)/.test(name)) code(start, value, /^bind:(?:class|\w+Class)$/.test(name))
				}
				place += whole.length
			}
			place++
		} else place++
	}
	return { declared, edits: edits.filter(([start, end, text]) => template.slice(start, end) !== text), used }
}

const specifier = (from: string, to: string) => {
	const path = posix.relative(posix.dirname(from), to)
	return (path.startsWith('.') ? path : `./${path}`).replace(/\.ts$/, '')
}

/** One import for each module, with its types apart. */
const importsOf = (names: Iterable<string>, file: string, indent: string) => {
	const lines: string[] = []
	const groups = new Map<string, string[]>()
	for (const name of [...names].toSorted()) {
		const found = known.get(name)
		if (!found) continue
		const inPackage = own.has(found.from) ? found.from : moved.get(found.from)
		if (/^(?:app|shared|\.meeko)\//.test(found.from) && !inPackage) throw new Error(`${file} uses ${name}, which is of the lab (${found.from})`)
		if (inPackage === file) continue
		const from = inPackage ? specifier(file, inPackage) : found.from
		if (found.name === '*') {
			lines.push(`${indent}import * as ${name} from '${from}'`)
			continue
		}
		const key = `${found.type ? 'import type' : 'import'} | ${from}`
		groups.set(key, [...(groups.get(key) ?? []), found.name === name ? name : `${found.name} as ${name}`])
	}
	for (const [key, members] of groups) {
		const [start, from] = key.split(' | ')
		lines.push(`${indent}${start} { ${members.join(', ')} } from '${from}'`)
	}
	return lines
}

const importEdits = (source: ts.SourceFile, file: string, to: string): Edit[] =>
	source.statements.flatMap((statement): Edit[] => {
		if (!(ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) || !statement.moduleSpecifier || !ts.isStringLiteral(statement.moduleSpecifier)) return []
		const { text } = statement.moduleSpecifier
		if (!text.startsWith('.')) return []
		const place = moved.get(`${posix.join(posix.dirname(file), text)}.ts`)
		if (!place) throw new Error(`${file} imports ${text}, which does not go to the package`)
		return [[statement.moduleSpecifier.getStart(source) + 1, statement.moduleSpecifier.end - 1, specifier(to, place)]]
	})

/** The flags are served by the module, apart from those of the app. */
const ownPaths = (text: string) => text.replaceAll('`/flags/$', '`/_meeko-ui/flags/$')

const convertCode = (file: string, to: string) => {
	const text = read(file)
	const { declared, edits, source, used } = readCode(text, to)
	const imports = importsOf(
		[...used].filter((name) => !declared.has(name)),
		to,
		'',
	)
	const body = apply(text, [...edits, ...importEdits(source, file, to)])
	return ownPaths(`${imports.join('\n')}${imports.length ? '\n' : ''}${body}`)
}

const convertPiece = (file: string, to: string) => {
	const text = read(file)
	const [, open = '<script lang="ts">\n', script = ''] = /^(<script[^>]*>\n)([\s\S]*?)<\/script>/.exec(text) ?? []
	const templateStart = text.indexOf('<template>')
	const code = readCode(script, to)
	// `generic="T extends UIOptionValue"` is of the script too.
	const [, generic] = /generic="([^"]*)"/.exec(open) ?? []
	if (generic) for (const name of readCode(`type Of<${generic}> = 0`, to).used) code.used.add(name)
	const template = readTemplate(text.slice(templateStart), to)
	const declared = new Set([...code.declared, ...template.declared])
	const imports = importsOf(
		[...new Set([...code.used, ...template.used])].filter((name) => !declared.has(name)),
		to,
		'\t',
	)
	const head = `${imports.join('\n')}${imports.length ? '\n' : ''}`
	return ownPaths(`${open}${head}${apply(script, [...code.edits, ...importEdits(code.source, file, to)])}</script>\n\n${apply(text.slice(templateStart), template.edits)}`)
}

const write = (path: string, text: string) => {
	const file = join(target, path)
	mkdirSync(dirname(file), { recursive: true })
	writeFileSync(file, text)
}

for (const folder of ['components', 'composables', 'messages', 'types', 'utils'])
	for (const file of globSync(`src/app/${folder}/**/*.{ts,meeko}`, { cwd: target })) {
		const path = file.replaceAll('\\', '/')
		// The ones that are written, and not brought: they say so in their first line.
		if (own.has(path) || /\.(?:generated|d)\.ts$/.test(path)) continue
		rmSync(join(target, path))
	}

for (const [file, to] of moved) write(to, file.endsWith('.meeko') ? convertPiece(file, to) : convertCode(file, to))

for (const file of ['reset', 'themes', 'base'].map((name) => `app/styles/${name}.css`)) write(`src/${file}`, styleOf(read(file)))
for (const file of styles) write(`src/${file}`, styleOf(read(file)))
write(
	'src/app/styles/ui.css',
	read('app/styles/main.css')
		.replace(/^@layer .*\n/m, "@import './layers.css';\n")
		.replace(/^\/\*.*\*\/\n/, '')
		.replace(/\n@import '\.\/lab\.css';\n/, '')
		.replace("@import './base.css';\n", "@import './base.css';\n@import './icon.css';\n"),
)

/** The names of the package that an app has to import. */
const appImports = (names: Iterable<string>) => {
	const values = new Set<string>()
	const types = new Set<string>()
	for (const name of names) {
		const found = known.get(name)
		const to = found && moved.get(found.from)
		if (!to || COMPOSABLES.has(name)) continue
		if (found.name !== '*') (found.type ? types : values).add(name)
		else if (to.includes('/internal/')) throw new Error(`An app uses ${name}, which is a part of a piece`)
	}
	const line = (word: string, members: Set<string>) => (members.size ? [`${word} { ${[...members].toSorted().join(', ')} } from '@meekojs/ui/runtime'`] : [])
	return [...line('import type', types), ...line('import', values)]
}

/** The imports of a file of the lab, when what they bring is now of the package. */
const pageImports = (source: ts.SourceFile, file: string): Edit[] =>
	source.statements.flatMap((statement): Edit[] => {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || !statement.moduleSpecifier.text.startsWith('.')) return []
		const path = `${posix.join(posix.dirname(file), statement.moduleSpecifier.text)}.ts`
		return moved.has(path) ? [[statement.moduleSpecifier.getStart(source) + 1, statement.moduleSpecifier.end - 1, '@meekojs/ui/runtime']] : []
	})

const convertScript = (script: string, file: string, indent: string, also: Iterable<string> = []) => {
	const { declared, edits, source, used } = readCode(script, file)
	const imports = appImports([...used, ...also].filter((name) => !declared.has(name)))
	return imports.map((line) => `${indent}${line}\n`).join('') + apply(script, [...edits, ...pageImports(source, file)])
}

const convertPage = (file: string) => {
	const text = read(file)
	const start = text.indexOf('<template>')
	const end = text.lastIndexOf('</template>')
	const template = readTemplate(text.slice(start, end), file, true)
	const scripts = text.slice(0, start)
	let isFirst = !scripts.includes('<script lang')
	const head = scripts.replaceAll(/(<script([^>]*)>\n)([\s\S]*?)(<\/script>)/g, (_, open: string, attributes: string, script: string, close: string) => {
		const isServer = attributes.includes('server')
		return open + convertScript(script, file, '\t', isServer ? [] : [...template.used].filter((name) => !template.declared.has(name))) + close
	})
	isFirst &&= appImports(template.used).length > 0
	if (isFirst) throw new Error(`${file} has no script for its imports`)
	return head + apply(text.slice(start, end), template.edits) + styleOf(text.slice(end))
}

/** Those of what goes to the package, and those that measure it with the examples of the lab. */
const tests = filesIn('tests', '.ts').filter((file) => {
	const used = [...read(file).matchAll(/'#(.*)'/g)].map(([, path]) => path!)
	return !used.length || !used.every(isOfLab) || file.endsWith('/contrast.test.ts')
})
for (const file of globSync('tests/*.ts', { cwd: target })) rmSync(join(target, file))
for (const file of tests)
	write(
		file,
		read(file)
			.replaceAll(/'#((?:app|shared|server)\/.*)'/g, (_, path: string) => `'../${moved.get(path) ?? `playground/${path}`}'`)
			.replaceAll(/'\.\.\/app\/utils\/([\w-]+)'/g, "'../src/app/utils/$1'")
			.replace('../public/flags/', '../src/app/flags/')
			.replace("'../app/styles/", "'../src/app/styles/")
			.replace("'app/components'", "'src/app/components'")
			.replace("readdirSync(folder).filter((name) => name.startsWith('UI') && ", "readdirSync(folder, { encoding: 'utf8', recursive: true }).filter((name) => "),
	)

/** The pages of the lab are the app that tries the package: `playground`, whose configuration is its own. */
const pages = [...['pages', 'layouts', 'components', 'composables', 'utils'].flatMap((folder) => filesIn(`app/${folder}`, '')), ...filesIn('shared', '.ts'), ...filesIn('server', '.ts'), 'app/app.meeko'].filter((file) => /\.(?:meeko|ts)$/.test(file) && !moved.has(file))
for (const folder of ['app', 'public', 'server', 'shared']) rmSync(join(target, 'playground', folder), { force: true, recursive: true })
for (const file of pages) {
	const text = file.endsWith('.meeko') ? convertPage(file) : convertScript(read(file), file, '')
	// It is a composable of the package: nobody copies it.
	write(`playground/${file}`, text.replace("'app/composables/useSearchFilters.ts', ", '').replaceAll("'/flags/", "'/_meeko-ui/flags/"))
}
write('playground/app/styles/main.css', styleOf(read('app/styles/lab.css')).replace(/^\/\*.*\*\/\n/, ''))
for (const folder of ['avatars', 'products']) cpSync(join(root, 'public', folder), join(target, 'playground/public', folder), { recursive: true })

console.log(`${pages.length} files of the playground, and ${tests.length} of tests`)
console.log(`${moved.size} files and ${styles.length + 4} sheets, with ${classes.size} classes`)
if (process.argv.includes('--verbose')) console.log(report.join('\n'))
