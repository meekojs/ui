import assert from 'node:assert/strict'
import { test } from 'node:test'

import { bestMatch, matchesText } from '../src/app/utils/matchesText.ts'

test('finds a text by its words, without accents, capitals or order', () => {
	const cases: [text: string, search: string, isFound: boolean][] = [
		['México', 'mexico', true],
		['Mexico', 'MÉX', true],
		['Ana María Ruiz', 'ruiz ana', true],
		['Ana María Ruiz', '  maria  ', true],
		['Ana María Ruiz', 'ana pérez', false],
		['Perú', '', true],
	]

	for (const [text, search, isFound] of cases) assert.equal(matchesText(text, search), isFound, `${search} in ${text}`)
})

test('chooses the best of what it finds', () => {
	const options = [
		{ keywords: 'CountrySelect', label: 'UICountrySelect' },
		{ keywords: 'Select', label: 'UISelect' },
		{ label: 'Panamá' },
		{ label: 'Panama City' },
	]
	const cases: [search: string, label: string][] = [
		['select', 'UISelect'],
		['sel', 'UISelect'],
		['country', 'UICountrySelect'],
		['panama', 'Panamá'],
		['city', 'Panama City'],
		['otra cosa', 'UICountrySelect'],
	]

	for (const [search, label] of cases) assert.equal(bestMatch(options, search)?.label, label, search)
})
