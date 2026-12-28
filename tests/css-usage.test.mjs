// No CSS is left over: every sheet is loaded, and what it declares is something that a component writes or reads. What
// is of the content (code.css, prose.css) has classes without `ui-`, and the tokens are of the app too: neither is here.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import test from 'node:test'

import { kebab } from '../scripts/generate/names.ts'
import { colors, elevations, radii, sizes, variants } from '../src/app/lib/theme/look.ts'
import { walkCss } from './helpers/css-rules.mjs'
import { code, isRule, list, read, shared, sheets, styles } from './helpers/css-sources.mjs'

const packageFile = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const { components: api } = JSON.parse(packageFile('api.json'))
const everySheet = [...sheets, ...styles]
const everyCode = [...code.values()].join('\n')
const blocks = everySheet.flatMap(({ path, tree }) => [...walkCss(tree)].map(({ block }) => ({ path, ...block })))
const declarations = blocks.flatMap(({ declarations }) => declarations)

/** Whether a text has a name whole: `ui-card` is not in `ui-card__header`. */
const names = (text, name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(text)
const classesOf = (tree) => new Set([...walkCss(tree)].filter(({ block }) => isRule(block)).flatMap(({ block }) => Array.from(block.prelude.matchAll(/\.(ui-[\w-]+)/g), ([, name]) => name)))

/** The sheets that a sheet imports, by their path from src/. */
const importsOf = (path) => Array.from(read(path).matchAll(/^@import '(\.[^']+)'/gm), ([, target]) => join(dirname(path), target))
/** Those sheets and the ones that they import. */
const loadedBy = (paths, loaded = new Set()) => {
	for (const path of paths) if (!loaded.has(path)) loadedBy(importsOf(path), loaded.add(path))
	return loaded
}

test('every sheet is an entry of the package, one that the module adds or one that another imports', () => {
	const entries = `${packageFile('package.json')}${list('module/*.ts').map(read).join('')}`
	const all = list('app/**/*.css')
	const loaded = loadedBy(all.filter((path) => entries.includes(`${path}"`) || entries.includes(`${path}'`) || (dirname(path) === 'app/styles' && entries.includes(`'${path.slice('app/styles/'.length)}'`))))
	assert.deepEqual(
		all.filter((path) => !loaded.has(path)),
		[],
	)
})

/** The values that look() gives to the class of each axis. */
const axes = { variant: variants, tone: colors, size: sizes, radius: radii, elevation: elevations }
/** Classes for the app, which no component writes. */
const ofTheApp = new Set(['ui-surface-soft', 'ui-surface-subtle'])
/** `ui-text--align-${align}`: the beginning of a class, with the file that writes the rest. */
const composed = [...code].flatMap(([path, text]) => Array.from(text.matchAll(/\b(ui-[\w-]+-)\$\{/g), ([, prefix]) => ({ prefix, path })))

const valuesOf = ({ control, options = [] }) => (control === 'boolean' ? ['true', 'false'] : options.map(String))
/**
 * Whether the file that composes a class can give it that ending: a number, a text of the code of its folder or a value
 * of the prop with that name. A class that is not named after a prop takes the values of any, and those of its types.
 */
function gives({ prefix, path }, name) {
	const value = name.slice(prefix.length)
	const folder = dirname(path)
	const { props = [] } = api[`UI${folder.split('/').slice(3).join('')}`] ?? {}
	const prop = props.find((candidate) => prefix.endsWith(`--${kebab(candidate.name)}-`))
	const beside = [...code].filter(([other]) => other === path || (path.endsWith('/Index.meeko') && other.startsWith(`${folder}/`) && !(prop && other.endsWith('/types.ts')))).map(([, text]) => text)
	return /^\d+$/.test(value) || (prop ? [prop] : props).flatMap(valuesOf).includes(value) || new RegExp(`['"\`]${value}['"\`]|\\b${value}:`).test(beside.join('\n'))
}

test('a class of a sheet is one that a component writes, with a value that it can have', () => {
	const inTransitions = new Set(declarations.filter(([property]) => property === 'view-transition-class').map(([, value]) => value))
	// The raw hues are for the app, which loads them apart.
	const unused = everySheet
		.filter(({ path }) => path !== 'app/styles/hues.css')
		.flatMap(({ path, tree }) =>
			[...classesOf(tree)]
				.filter((name) => {
					const [, axis, value] = /^ui-(variant|tone|size|radius|elevation)-(.+)$/.exec(name) ?? []
					if (axis) return !axes[axis].includes(value) && !names(everyCode, name)
					return !ofTheApp.has(name) && !inTransitions.has(name) && !names(everyCode, name) && !composed.some((start) => name.startsWith(start.prefix) && gives(start, name))
				})
				.map((name) => `${path}: ${name}`),
		)
	assert.deepEqual(unused, [])
})

test('a sheet paints its component only with the values that its props have', () => {
	const unused = sheets.flatMap(({ path, name, tree }) => {
		const { props } = api[`UI${dirname(path).split('/').slice(3).join('')}`]
		const ownAxis = new RegExp(`(?:&|\\.${name}(?![\\w-]))[\\w.-]*\\.ui-(variant|size|radius|elevation)-([\\w-]+)`, 'g')
		return [...walkCss(tree)]
			.flatMap(({ block }) => [...block.prelude.matchAll(ownAxis)])
			.filter(([, axis, value]) => !props.find((prop) => prop.name === axis)?.options?.includes(value))
			.map(([selector]) => `${path}: ${selector}`)
	})
	assert.deepEqual(unused, [])
})

test('an attribute data-* of a sheet is one that the code writes', () => {
	/** Those that Meeko writes on its own. */
	const ofMeeko = new Set(['data-meeko-hydrated'])
	const camel = (attribute) => attribute.slice('data-'.length).replace(/-(\w)/g, (_, letter) => letter.toUpperCase())
	const unused = [...sheets, ...shared].flatMap(({ path, tree }) =>
		[...walkCss(tree)]
			.flatMap(({ block }) => Array.from(block.prelude.matchAll(/\[(data-[\w-]+)/g), ([, attribute]) => attribute))
			.filter((attribute) => !ofMeeko.has(attribute) && !names(everyCode, attribute) && !names(everyCode, `dataset\\.${camel(attribute)}`))
			.map((attribute) => `${path}: ${attribute}`),
	)
	assert.deepEqual(unused, [])
})

test('every @keyframes is an animation of a sheet', () => {
	const values = declarations.map(([, value]) => value ?? '').join('\n')
	const animations = blocks.filter(({ prelude }) => prelude.startsWith('@keyframes')).map(({ path, prelude }) => ({ path, name: prelude.slice('@keyframes '.length) }))
	assert.ok(animations.length > 0)
	assert.deepEqual(
		animations.filter(({ name }) => !names(values, name)),
		[],
	)
})

test('a variable that a component or a piece declares is one that something reads', () => {
	const values = [...declarations.map(([, value]) => value ?? ''), ...blocks.map(({ prelude }) => prelude)].join('\n')
	const unused = [...sheets, ...shared].flatMap(({ path, tree }) => {
		const declared = new Set([...walkCss(tree)].flatMap(({ block }) => block.declarations.map(([property]) => property).filter((property) => property.startsWith('--'))))
		return [...declared].filter((name) => !names(values, name) && !names(everyCode, name)).map((name) => `${path}: ${name}`)
	})
	assert.deepEqual(unused, [])
})

/** Classes that a component takes from a constant of lib, by its name: `buttonClass`. */
const constants = [...code].filter(([path]) => path.startsWith('app/lib/')).flatMap(([, text]) => Array.from(text.matchAll(/export const (\w+) = '(ui-[^']+)'/g), ([, name, classes]) => ({ name, classes })))

/**
 * What a component writes itself, in its folder and in the pieces of components/shared that it renders; what the modules
 * of lib that it imports may write for it; and the sheets of the components that it renders.
 */
function writtenBy(folder) {
	const files = new Set([...code.keys()].filter((path) => dirname(path) === folder || dirname(path) === `${folder}/internal`))
	const rendered = new Set()
	const lib = new Set()
	for (const path of files) {
		for (const [, specifier] of code.get(path).matchAll(/from '(\.[^']+)'/g)) {
			const target = join(dirname(path), specifier)
			if (target.startsWith('app/lib/')) lib.add(`${target}.ts`)
			else if (target.endsWith('/Index.meeko')) rendered.add(join(dirname(target), 'style.css'))
			else if (target.endsWith('.meeko')) files.add(target)
		}
	}
	const text = [...files].map((path) => code.get(path)).join('\n')
	const taken = constants.filter(({ name }) => new RegExp(`import \\{[^}]*\\b${name}\\b`).test(text)).map(({ classes }) => classes)
	return { text: [text, ...taken].join('\n'), rendered, withLib: [text, ...[...lib].map((path) => code.get(path))].join('\n') }
}

// `meeko build` takes out the sheets of the components that the app does not use: one that a component does not import
// is missing there, and one that it does not need stays.
test('a sheet imports those of the classes that its component writes, and no other', () => {
	const always = loadedBy(['app/styles/ui.css'])
	const isOf = ({ name }, className) => className === name || className.startsWith(`${name}__`) || className.startsWith(`${name}--`)
	const wrong = sheets.flatMap((sheet) => {
		const { text, rendered, withLib } = writtenBy(dirname(sheet.path))
		const classes = [...new Set(Array.from(text.matchAll(/(?<![\w-])ui-[a-z][\w-]*/g), ([name]) => name))]
		const loaded = loadedBy([sheet.path, ...[...rendered].filter((path) => sheets.some((other) => other.path === path))], new Set(always))
		const missing = classes.flatMap((name) => {
			const owners = sheets.filter((other) => isOf(other, name))
			const paths = (owners.length ? owners : styles.filter(({ tree }) => classesOf(tree).has(name))).map(({ path }) => path)
			return paths.length && !paths.some((path) => loaded.has(path)) ? [`${sheet.path} does not import ${paths.join(' or ')}: ${name}`] : []
		})
		const extra = importsOf(sheet.path)
			.filter((path) => !rendered.has(path))
			.filter((path) => {
				const imported = everySheet.find((other) => other.path === path)
				const own = [...classesOf(imported.tree)].filter((name) => !imported.name || isOf(imported, name))
				return !own.some((name) => names(withLib, name) || names(sheet.css, name) || composed.some(({ prefix }) => name.startsWith(prefix) && withLib.includes(prefix)))
			})
			.map((path) => `${sheet.path} imports ${path} for nothing`)
		return [...missing, ...extra]
	})
	assert.deepEqual(wrong, [])
})
