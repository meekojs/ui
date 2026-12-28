import type { UIMessageOverrides, UIMessages, UIMessagesConfig, UITexts } from '../types/messages'

import { english } from '../messages/en'
import { spanish } from '../messages/es'
import { DEFAULT_LOCALE, pluralRules } from './intl'
import { formatNumber } from './number'

/** Those that come with the pieces. */
const OWN: Readonly<Record<string, UIMessageOverrides>> = { en: english, es: spanish }

/** `EN` is `en`, and `pt-br` is `pt-BR`. `undefined` if it is not a language: a page never fails over that. */
const canonical = (locale: string | undefined) => {
	try {
		return locale ? Intl.getCanonicalLocales(locale)[0] : undefined
	} catch {
		return undefined
	}
}

/** From the one that is read last to the first: the base language goes before its region. */
const chainOf = (locale: string) => {
	const base = locale.split('-')[0]!
	return base === locale ? [locale] : [base, locale]
}

type Tree = { readonly [key: string]: string | Tree }

const merge = (base: Tree, over: Tree): Tree =>
	Object.fromEntries(
		Object.entries(base).map(([key, value]) => {
			const next = Object.hasOwn(over, key) ? over[key] : undefined
			if (next === undefined) return [key, value]
			// The cases of a plural are of one language: those of another are not mixed with them.
			return [key, typeof value === 'object' && typeof next === 'object' && next.other === undefined ? merge(value, next) : next]
		}),
	)

const fill = (text: string, values: Readonly<Record<string, string>>) => text.replaceAll(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)

/** The texts of a language: Spanish, over it `config.locale`, and over it the one that is asked for. In each one, those of the app win. */
export const createTexts = (asked?: string, config: UIMessagesConfig = {}): UITexts => {
	const fallback = canonical(config.locale) ?? DEFAULT_LOCALE
	const locale = canonical(asked) ?? fallback
	const given = new Map(Object.entries(config.messages ?? {}).map(([tag, messages]) => [canonical(tag), messages]))
	const layers = [...new Set([fallback, locale].flatMap(chainOf))].flatMap((tag) => [Object.hasOwn(OWN, tag) ? OWN[tag] : undefined, given.get(tag)])
	const messages = layers.reduce<Tree>((texts, layer) => (layer ? merge(texts, layer as Tree) : texts), spanish) as UIMessages
	const number: UITexts['number'] = (value, decimals = 0, least = decimals) => formatNumber(value, decimals, least, locale)
	return {
		fill,
		locale,
		messages,
		number,
		plural: (text, count, values) => fill(text[pluralRules(locale, {}).select(count)] ?? text.other, { count: number(count), ...values }),
	}
}
