import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

/** The name of a key is the same in every language. */
const SAME = new Set(['K'])

const NAMES = /\s(?:alt|aria-label|aria-roledescription|data-tooltip|description|label|placeholder|title|\w+(?:Label|Text))="([^"]*\p{L}[^"]*)"/gu

/** What a template says by itself, and not from the messages, a prop or a snippet. */
const textsOf = (source: string) => {
	const template = source.slice(source.indexOf('<template>')).replaceAll(/<!--[\s\S]*?-->/g, '')
	const written = template.replaceAll(/"[^"]*"/g, '""').matchAll(/>([^<]+)</g)
	const words = [...written].map(([, text = '']) => text.replaceAll(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, '').trim()).filter((text) => /\p{L}/u.test(text) && !SAME.has(text))
	return [...words, ...[...template.matchAll(NAMES)].map(([, name]) => name)]
}

test('no piece has a text of its own that could not be translated', () => {
	const folder = 'src/app/components'
	const pieces = readdirSync(folder, { encoding: 'utf8', recursive: true }).filter((name) => name.endsWith('.meeko'))

	const texts = pieces.flatMap((name) => textsOf(readFileSync(`${folder}/${name}`, 'utf8')).map((text) => `${name}: ${text}`))

	assert.ok(pieces.length > 50)
	assert.deepEqual(texts, [])
})
