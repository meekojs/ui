import assert from 'node:assert/strict'
import test from 'node:test'

import type { PackageApi } from '../scripts/generate/api.ts'

import { pieces } from '../scripts/design-system/pieces.ts'
import { colorTokens } from '../scripts/design-system/tokens.ts'
import { readJson, readText } from '../scripts/generate/files.ts'

test('a card of the design system names a piece and sections of its page that exist', () => {
	const { components } = readJson<PackageApi>('api.json')
	const gone = Object.entries(pieces).flatMap(([name, { page, sections }]) => {
		const source = readText(`playground/app/pages/${page}.meeko`) ?? ''
		// One that comes from a loop, `variante-${variant}`, is any with its start.
		const known = [...source.matchAll(/\bid="`?([^"`$]+)(\$)?/g)].map(
			([, start, isPart]) =>
				(id: string) =>
					isPart ? id.startsWith(start!) : id === start,
		)
		const ids = sections.map((section) => (typeof section === 'string' ? section : section.id)).filter((id) => !known.some((isIt) => isIt(id)))
		return [...(components[name] ? [] : [name]), ...ids.map((id) => `${name}: ${page}#${id}`)]
	})
	assert.deepEqual(gone, [], 'bring scripts/design-system/pieces.ts up to date')
})

test('the design system says what every color is for, with its value in each scheme', () => {
	const colors = colorTokens()
	const unread = colors.filter(({ value }) => ![value.light, value.dark].every((color) => /^(?:#[\da-f]{6}|rgb\([\d ./]+\))$/.test(color)))
	assert.ok(colors.length > 0)
	assert.deepEqual(unread, [])
})
