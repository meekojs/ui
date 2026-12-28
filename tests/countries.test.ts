import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'

import { countryCodes, countryName, countryOption, listCountries } from '../src/app/utils/countries.ts'
import { matchesText } from '../src/app/utils/matchesText.ts'

const find = (search: string) =>
	countryCodes
		.map((code) => countryOption(code))
		.filter(({ keywords, label }) => matchesText(`${label} ${keywords}`, search))
		.map(({ value }) => value)

test('every country has its flag', () => {
	const missing = countryCodes.filter((code) => !existsSync(new URL(`../src/app/flags/${code.toLowerCase()}.svg`, import.meta.url)))

	assert.deepEqual(missing, [])
})

test('they are in order by name', () => {
	for (const locale of ['es', 'en']) {
		const names = listCountries(locale).map((code) => countryName(code, locale))
		assert.equal(names.length, countryCodes.length)
		assert.deepEqual(names, [...names].sort(new Intl.Collator(locale).compare))
	}
})

test('a country is found by its name, its code and its other names', () => {
	const cases: [search: string, code: string][] = [
		['mexico', 'MX'],
		['usa', 'US'],
		['holanda', 'NL'],
		['inglaterra', 'GB'],
		['germany', 'DE'],
	]

	for (const [search, code] of cases) assert.ok(find(search).includes(code as never), search)
})
