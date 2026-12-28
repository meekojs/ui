import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'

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

test('each class that a piece writes is in a sheet', () => {
	const written = read('src/app/**/*.{meeko,ts}').flatMap(({ file, text }) =>
		// Neither one that is completed, as `ui-badge-${tone}`, nor the name of a symbol.
		[...text.replaceAll(/Symbol\.for\([^)]*\)/g, '').matchAll(/(?<=["'`\s.])ui-[a-z][\w-]*(?![\w-]|\$\{)/g)].map(([name]) => ({ file, name })),
	)

	const missing = written.filter(({ name }) => !name.endsWith('-') && !classes.has(name)).map(({ file, name }) => `${file}: ${name}`)

	assert.ok(written.length > 300)
	assert.deepEqual([...new Set(missing)], [])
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
