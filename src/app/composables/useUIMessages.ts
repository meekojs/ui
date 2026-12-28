import type { ContextKey } from '@meekojs/meeko'

import { createContext, inject } from '@meekojs/meeko'

import type { UIMessagesConfig, UITexts } from '../types/messages'

import { createTexts } from '../utils/createTexts'

/** What the app says in its own way. */
export const uiMessagesKey: ContextKey<UIMessagesConfig> = createContext<UIMessagesConfig>('ui.messages')

// That of `@meekojs/meeko/i18n`, by its name: without that module there is nothing to import.
const i18nKey = Symbol.for('meeko.i18n') as ContextKey<{ readonly locale: string }>

const optional = <T>(key: ContextKey<T>) => {
	try {
		return inject(key)
	} catch {
		return undefined
	}
}

const NO_CONFIG: UIMessagesConfig = {}

/** By app and language: a page has many pieces, and all of them say the same. */
const known = new WeakMap<UIMessagesConfig, Map<string, UITexts>>()

/**
 * What a piece says by itself, in the language of the page: that of `i18n`, or `locale` of `ui.messages`. It is read once:
 * another language is another page. So the server and the browser always say the same.
 */
export const useUIMessages = (): UITexts => {
	const config = optional(uiMessagesKey) ?? NO_CONFIG
	const asked = optional(i18nKey)?.locale
	const byLocale = known.get(config) ?? new Map<string, UITexts>()
	known.set(config, byLocale)
	const texts = byLocale.get(asked ?? '') ?? createTexts(asked, config)
	byLocale.set(asked ?? '', texts)
	return texts
}
