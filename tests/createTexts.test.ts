import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createTexts } from '../src/app/utils/createTexts.ts'

const config = { locale: 'en', messages: { en: { form: { submit: 'Store' } }, pt: { common: { close: 'Fechar' }, select: { chosen: { one: '{count} escolhido', other: '{count} escolhidos' } } }, 'pt-BR': { common: { close: 'Fechar já' } } } }

test('a text is that of the app, then that of the language, and then those that are read when it has none', () => {
	const cases: [locale: string | undefined, submit: string, close: string][] = [
		[undefined, 'Store', 'Close'],
		['es', 'Guardar', 'Cerrar'],
		['EN-us', 'Store', 'Close'],
		['pt', 'Store', 'Fechar'],
		['pt-br', 'Store', 'Fechar já'],
		['not a language', 'Store', 'Close'],
		['constructor', 'Store', 'Close'],
	]

	for (const [locale, submit, close] of cases) {
		const { common, form } = createTexts(locale, config).messages
		assert.deepEqual([form.submit, common.close], [submit, close], String(locale))
	}
})

test('without a language nor a config it speaks Spanish', () => {
	const { locale, messages } = createTexts()

	assert.deepEqual([locale, messages.common.close], ['es', 'Cerrar'])
})

test('a number chooses its text and is written as in its language', () => {
	const cases: [locale: string, count: number, text: string][] = [
		['es', 1, '1 elegido'],
		['es', 12_345, '12.345 elegidos'],
		['en', 12_345, '12,345 chosen'],
		['pt', 2, '2 escolhidos'],
	]

	for (const [locale, count, text] of cases) {
		const { messages, plural } = createTexts(locale, config)
		assert.equal(plural(messages.select.chosen, count), text)
	}
})

test('every text in English asks for the same as in Spanish', () => {
	const holesOf = (tree: object, path = ''): string[] => Object.entries(tree).flatMap(([key, value]: [string, object | string]) => (typeof value === 'object' ? holesOf(value, `${path}${key}.`) : [`${path}${key}: ${[...value.matchAll(/\{\w+\}/g)].map(String).sort().join(' ')}`]))

	assert.deepEqual(holesOf(createTexts('en').messages).sort(), holesOf(createTexts('es').messages).sort())
})
