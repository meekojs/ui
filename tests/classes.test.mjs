import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'

import { ownParts, stableClasses, stableUtilities } from '../scripts/generate/classes.ts'

const read = (pattern) => globSync(pattern).map((file) => ({ file: file.replaceAll('\\', '/'), text: readFileSync(file, 'utf8') }))

const sheets = read('src/app/styles/{components,utilities,tokens}/*.css').concat(read('src/app/styles/{base,icon,reset,themes}.css'))
for (const sheet of sheets) sheet.text = sheet.text.replaceAll(/\/\*[\s\S]*?\*\//g, '')

const classes = new Set(sheets.flatMap(({ text }) => [...text.replaceAll('@layer ui.', '').matchAll(/\.([a-z][\w-]*)/gi)].map(([, name]) => name)))

/** Of what comes from somewhere else: the icon of an app, or the code and the Markdown that it has painted. */
const foreign = new Set(['contains-task-list', 'footnotes', 'meeko-icon', 'shiki', 'task-list-item'])

test('each class and animation of the package has its prefix: an app may also have a `card`', () => {
	const animations = sheets.flatMap(({ text }) => [...text.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name))

	const names = [...classes, ...animations].filter((name) => !name.startsWith('ui-') && !foreign.has(name))

	assert.ok(classes.size > 250)
	assert.deepEqual(names, [])
})

test('each class of a view transition that a sheet moves is given to something', () => {
	const css = sheets.map(({ text }) => text).join('\n')
	const given = new Set([...css.matchAll(/view-transition-class: ([\w-]+)/g)].map(([, name]) => name))
	const moved = [...css.matchAll(/::view-transition-[\w-]+\(\*?\.([\w-]+)\)/g)].map(([, name]) => name)

	assert.ok(moved.length > 0)
	assert.deepEqual(
		moved.filter((name) => !given.has(name)),
		[],
	)
})

test('each class that a piece writes is in a sheet', () => {
	const written = read('src/app/**/*.{meeko,ts}').flatMap(({ file, text }) =>
		// Neither one that is completed, as `ui-badge-${tone}`, nor the name of a symbol.
		[...text.replaceAll(/Symbol\.for\([^)]*\)/g, '').matchAll(/(?<=["'`\s.])ui-[a-z][\w-]*(?![\w-]|\$\{)/g)].map(([name]) => ({ file, name })),
	)

	const missing = written.filter(({ name }) => !name.endsWith('-') && !classes.has(name)).map(({ file, name }) => `${file}: ${name}`)

	assert.ok(written.length > 300)
	assert.deepEqual([...new Set(missing)], [])
})

/** What a piece paints: also with its own parts, which an app does not see. */
const sourceOf = (piece) => {
	const source = readFileSync(`src/app/components/${piece}.meeko`, 'utf8')
	return [source, ...[...source.matchAll(/from '\.\/(internal\/\w+\.meeko)'/g)].map(([, part]) => readFileSync(`src/app/components/${part}`, 'utf8'))].join('\n')
}

test('each stable class is of a part of its piece, which writes it, and is in a sheet', () => {
	const { components } = JSON.parse(readFileSync('api.json', 'utf8'))

	const broken = Object.entries(stableClasses).flatMap(([piece, parts]) => {
		const source = sourceOf(piece)
		const names = new Set(['root', ...ownParts, ...[...components[piece].props, ...components[piece].snippets].map(({ name }) => name)])
		return Object.entries(parts)
			.filter(([part, name]) => !names.has(part) || !classes.has(name) || !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(source))
			.map(([part, name]) => `${piece}.${part}: ${name}`)
	})

	assert.ok(Object.keys(stableClasses).length > 40)
	assert.deepEqual(broken, [])
})

test('each class that an app writes in its own elements is in a sheet, and in api.json', () => {
	const { utilities } = JSON.parse(readFileSync('api.json', 'utf8'))

	assert.deepEqual(utilities, stableUtilities)
	assert.deepEqual(
		Object.keys(stableUtilities).filter((name) => !classes.has(name)),
		[],
	)
})

test('the root of a piece is where it writes the class that it is given', () => {
	const apart = Object.entries(stableClasses).filter(([piece, { root }]) => root && !new RegExp(`bind:(?:class|cardClass)="[^"]*${root}(?![\\w-])[^"]*(?:ownClass|props\\.class)`).test(readFileSync(`src/app/components/${piece}.meeko`, 'utf8')))

	assert.deepEqual(
		apart.map(([piece]) => piece),
		[],
	)
})

test('the rules are in the layers of the package, so whatever an app writes wins over them', () => {
	// The icon of the theme goes over that of `@meekojs/icon`, which has no layer.
	const exceptions = ['src/app/styles/components/theme.css']

	const outside = sheets.filter(({ text }) => {
		const rest = text.replaceAll(/@(?:keyframes|position-try|property) [^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, '').trim()
		return rest && !/^@layer ui\.\w+ \{[\s\S]*\}$/.test(rest)
	})

	assert.deepEqual(
		outside.map(({ file }) => file),
		exceptions,
	)
})
