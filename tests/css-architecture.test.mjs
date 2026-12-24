// The rules of the plain CSS of the components (DESIGN.md): the layer of each rule, the names of the classes, and that
// the sheets and the templates name the same ones.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { parseCss, selectorsOf, walkCss } from './helpers/css-rules.mjs'

const root = fileURLToPath(new URL('../src/', import.meta.url))
const list = (pattern) => globSync(pattern, { cwd: root }).map((path) => path.replaceAll('\\', '/'))
const read = (path) => readFileSync(`${root}/${path}`, 'utf8')

const kebab = (name) =>
	name
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()

/** The sheet of each component, with the class of its root: `Item/Group/style.css` is `ui-item-group`. */
const sheets = list('app/components/{public,optional}/**/style.css').map((path) => ({ path, name: `ui-${dirname(path).split('/').slice(3).map(kebab).join('-')}`, css: read(path), tree: parseCss(read(path)) }))
const shared = list('app/styles/shared/*.css').map((path) => ({ path, css: read(path), tree: parseCss(read(path)) }))
/** What writes the classes: the templates and the code beside them. */
const templates = list('{app,editor}/{components,utils,plugins}/**/*.{meeko,ts}').map(read).join('\n')

const atRules = /^@(?:keyframes|property|font-face|supports|media|container|starting-style|layer|scope)\b/
const isRule = ({ prelude }) => !prelude.startsWith('@')
const inKeyframes = (parents) => parents.some(({ prelude }) => prelude.startsWith('@keyframes'))
/** The rules of a sheet, each with its layer. */
const rulesOf = ({ tree }) => [...walkCss(tree)].filter(({ block, parents }) => isRule(block) && !inKeyframes(parents)).map(({ block, parents }) => ({ ...block, parents, layer: parents.find(({ prelude }) => prelude.startsWith('@layer'))?.prelude.slice(7) }))

test('every rule is in its layer, and none is !important', () => {
	for (const sheet of [...sheets, ...shared]) {
		const allowed = sheets.includes(sheet) ? ['ui.components', 'ui.compose'] : ['ui.pieces', 'ui.axes', 'ui.compose']
		for (const { prelude, layer } of rulesOf(sheet)) {
			// A component styles what the app writes inside it, without a class of UI, under the look of any component.
			const ofTheApp = layer === 'ui.pieces' && !/\.ui-/.test(prelude)
			assert.ok(allowed.includes(layer) || ofTheApp, `${sheet.path}: ${prelude} is in ${layer ?? 'no layer'}`)
		}
		for (const { block } of walkCss(sheet.tree)) {
			if (!isRule(block)) assert.match(block.prelude, atRules, sheet.path)
			for (const [property, value] of block.declarations) assert.doesNotMatch(value ?? '', /!important/, `${sheet.path}: ${property}`)
		}
	}
})

test('a component writes the classes of its own name, and changes another one only in ui.compose', () => {
	for (const sheet of sheets) {
		const own = new RegExp(`\\.${sheet.name}(?:__[a-z0-9-]+|--[a-z0-9-]+)?(?![\\w-])`)
		for (const { prelude, parents, layer } of rulesOf(sheet)) {
			if (layer !== 'ui.components' || parents.some(isRule)) continue
			for (const selector of selectorsOf(prelude)) assert.match(selector, own, `${sheet.path}: ${selector} has no class of ${sheet.name}`)
		}
	}
})

test('the class of an option with values carries the name of its prop', () => {
	const { components } = JSON.parse(readFileSync(new URL('../api.json', import.meta.url), 'utf8'))
	for (const [name, { props }] of Object.entries(components)) {
		const root = `ui-${kebab(name.replace(/^UI/, ''))}`
		const booleans = new Set(props.filter(({ control }) => control === 'boolean').map((prop) => prop.name))
		const values = props.flatMap((prop) => (prop.options ?? []).filter((value) => !booleans.has(value)).map((value) => ({ prop: prop.name, value })))
		for (const { path, css } of sheets) for (const { prop, value } of values) assert.doesNotMatch(css, new RegExp(`\\.${root}--${value}(?![\\w-])`), `${path}: ${root}--${value} is ${root}--${kebab(prop)}-${value}`)
	}
})

test('a class of a sheet is one that a template writes', () => {
	// `ui-text--align-${align}` writes every class that starts like it.
	const composed = [...templates.matchAll(/\b(ui-[a-z0-9_-]+-)\$\{/g)].map(([, prefix]) => prefix)
	// The shared pieces join when the last recipe leaves: until then some wait for their components.
	for (const { path, tree } of sheets) {
		const classes = new Set([...walkCss(tree)].flatMap(({ block }) => (isRule(block) ? [...block.prelude.matchAll(/\.(ui-[\w-]+)/g)].map(([, name]) => name) : [])))
		for (const name of classes) {
			// The classes of the axes are written by look(), from the name of the prop.
			if (/^ui-(?:variant|size|radius|elevation)-/.test(name)) continue
			assert.ok(new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(templates) || composed.some((prefix) => name.startsWith(prefix)), `${path}: no template writes ${name}`)
		}
	}
})

test('a sheet reads left to right and right to left: no physical sides', () => {
	for (const { path, tree } of [...sheets, ...shared])
		for (const { block } of walkCss(tree))
			for (const [property, value] of block.declarations) {
				assert.doesNotMatch(property, /^(?:margin|padding|border)-(?:left|right)\b|^border-(?:top|bottom)-(?:left|right)-radius$/, `${path}: ${block.prelude}`)
				if (property === 'text-align') assert.doesNotMatch(value, /left|right/, `${path}: ${block.prelude}`)
			}
})

/** The longhands that a shorthand sets again. Prettier sorts the declarations, so a wrong order can come from formatting. */
const longhands = {
	inset: /^(?:top|right|bottom|left|inset-)/,
	'inset-inline': /^inset-inline-/,
	'inset-block': /^inset-block-/,
	margin: /^margin-/,
	'margin-inline': /^margin-inline-/,
	'margin-block': /^margin-block-/,
	padding: /^padding-/,
	'padding-inline': /^padding-inline-/,
	'padding-block': /^padding-block-/,
	border: /^border-(?!radius|.*-radius|spacing|collapse)/,
	'border-radius': /^border-.*-radius$/,
	background: /^background-/,
	font: /^(?:font-|line-height$)/,
	flex: /^flex-(?:grow|shrink|basis)$/,
	overflow: /^overflow-[xy]$/,
	transition: /^transition-/,
	animation: /^animation-(?!timeline|range)/,
	outline: /^outline-(?!offset)/,
	gap: /^(?:row|column)-gap$/,
}
test('a shorthand comes before its longhands, which it would undo', () => {
	const undone = [...sheets, ...shared, ...list('app/styles/*.css').map((path) => ({ path, tree: parseCss(read(path)) }))].flatMap((sheet) =>
		rulesOf(sheet).flatMap(({ prelude, declarations }) =>
			declarations.flatMap(([shorthand], index) =>
				declarations
					.slice(0, index)
					.filter(([name]) => longhands[shorthand]?.test(name))
					.map(([name]) => `${sheet.path} ${prelude}: ${shorthand} after ${name}`),
			),
		),
	)
	assert.deepEqual(undone, [])
})

/** A selector without what is in its parentheses: `.a:has(> b) > :not(.c)` is `.a:has > :not`. */
const outline = (selector) => {
	let depth = 0
	return [...selector].filter((char) => (char === '(' ? depth++ < 0 : char === ')' ? depth-- < 0 : depth === 0)).join('')
}
// In Chromium, a node that enters such a parent restyles the whole page: 23 ms instead of 1 in a page of 5000 nodes.
test('what a rule with :has() paints beside or inside its subject has a class or a tag', () => {
	const slow = [...sheets, ...shared].flatMap((sheet) =>
		rulesOf(sheet)
			.flatMap(({ prelude }) => selectorsOf(prelude))
			.filter((selector) => /:has\b.*[\s>+~]+(?:\*|(?::[\w-]+)+)$/.test(outline(selector)))
			.map((selector) => `${sheet.path} ${selector}`),
	)
	assert.deepEqual(slow, [])
})

test('a sheet that moves something says what it does with reduced motion, and names its animations', () => {
	for (const { path, css, tree } of [...sheets, ...shared]) {
		const blocks = [...walkCss(tree)]
		const moves = blocks.some(({ block }) => block.declarations.some(([property, value]) => /^(?:animation|transition)(?:-property)?$/.test(property) && value !== 'none'))
		if (moves) assert.match(css, /prefers-reduced-motion/, path)
		for (const { block } of blocks) if (block.prelude.startsWith('@keyframes')) assert.match(block.prelude, /^@keyframes ui-/, path)
	}
})
