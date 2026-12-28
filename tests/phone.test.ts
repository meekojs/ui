import assert from 'node:assert/strict'
import { test } from 'node:test'

import { callingCodeOf, countryOfPhone, formatNationalPhone, formatPhone, phoneCountry } from '../src/app/utils/callingCodes.ts'
import { countryCodes } from '../src/app/utils/countries.ts'
import { isPhone, parsePhone } from '../src/app/utils/phone.ts'

type Country = Parameters<typeof phoneCountry>[0]

test('reads a phone however it is written', () => {
	const cases: [text: string, country: Country, value: string][] = [
		['71234567', 'BO', '+59171234567'],
		['712-34 567', 'BO', '+59171234567'],
		['+591 71234567', 'MX', '+59171234567'],
		['0052 (55) 1234 5678', 'BO', '+525512345678'],
		['07911 123456', 'GB', '+447911123456'],
		['+44 (0)7911 123456', 'GB', '+447911123456'],
		// In Italy the 0 is part of the number.
		['06 1234 5678', 'IT', '+390612345678'],
		['1 (809) 555-0123', 'DO', '+18095550123'],
		['8 912 345-67-89', 'RU', '+79123456789'],
		['800 555 35 35', 'RU', '+78005553535'],
		['71234567', undefined, '71234567'],
		['+', 'BO', ''],
		['', 'BO', ''],
	]

	for (const [text, country, value] of cases) assert.equal(parsePhone(text, phoneCountry(country)), value, text)
})

test('knows where a phone is from', () => {
	const cases: [value: string, country: Country][] = [
		['+59171234567', 'BO'],
		['+12125550123', 'US'],
		['+14165550123', 'CA'],
		['+18095550123', 'DO'],
		['+79123456789', 'RU'],
		['+77012345678', 'KZ'],
		['+447911123456', 'GB'],
		['+390612345678', 'IT'],
		['+5', undefined],
		['71234567', undefined],
	]

	for (const [value, country] of cases) assert.equal(countryOfPhone(value), country, value)
})

test('shows it in groups, and what it shows can be read back', () => {
	const cases: [value: string, shown: string][] = [
		['+59171234567', '+591 7123 4567'],
		['+34612345678', '+34 612 345 678'],
		['+525512345678', '+52 551 234 5678'],
		['+8613800138000', '+86 138 0013 8000'],
	]

	for (const [value, shown] of cases) {
		const country = countryOfPhone(value)
		assert.equal(formatPhone(value), shown)
		assert.equal(parsePhone(shown), value)
		assert.equal(parsePhone(formatNationalPhone(value, country), phoneCountry(country)), value)
	}
})

test('a phone has its country, and neither too few digits nor too many', () => {
	const cases: [value: string, valid: boolean][] = [
		['+59171234567', true],
		['71234567', false],
		['+59171', false],
		['+5917123456789012', false],
		['', false],
	]

	for (const [value, valid] of cases) assert.equal(isPhone(value), valid, value)
})

test('only the places without phones of their own have no calling code', () => {
	assert.deepEqual(countryCodes.filter((code) => !callingCodeOf(code)).toString(), 'AQ,BV,GS,HM,UM,PN,TF')
})
