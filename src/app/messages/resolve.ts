import type { ContextKey } from '@meekojs/meeko'

import { createContext, inject } from '@meekojs/meeko'

import type { SelectStatus } from '../components/public/Select/types'
import type { UIMessageOverrides, UIMessages, UIMessagesConfig } from '../types/messages'

import { english } from './en'
import { spanish } from './es'

/** The texts of a document, with the locale they were chosen for. */
export interface LocalizedUIMessages extends UIMessages {
	readonly locale: string
}

export const uiMessagesKey = createContext<UIMessagesConfig>('@meekojs/ui/messages')

// The key that @meekojs/i18n publishes: a registered symbol, so UI reads the locale of the document
// without depending on that package. Without the module, the lookup finds no provider.
const i18nKey = Symbol.for('meeko.i18n') as ContextKey<{ readonly locale: string }>

/** The texts that come with the package. Spanish is complete and the last fallback of every locale. */
export const builtinMessages: Readonly<Record<string, UIMessages>> = { es: spanish, en: english }

const own = <T>(record: Readonly<Record<string, T>> | undefined, key: string): T | undefined => (record && Object.hasOwn(record, key) ? record[key] : undefined)

/**
 * The canonical form of a language tag (`EN` is `en` and `pt-br` is `pt-BR`), the one the texts are
 * keyed by; `undefined` when it is not a valid tag (`en-u`), which `toLocaleLowerCase` and `Intl` reject.
 */
export function canonicalLocale(locale: string | undefined): string | undefined {
	if (locale === undefined) return undefined
	try {
		return Intl.getCanonicalLocales(locale)[0]
	} catch {
		return undefined
	}
}

/** The language of last resort, the one whose texts are complete. */
const lastLocale = 'es'

/** A locale and its base language: `['pt-BR', 'pt']`. */
function localeChain(locale: string): readonly string[] {
	const base = locale.split('-')[0]!
	return base === locale ? [locale] : [locale, base]
}

/** The locales whose texts apply to a document, the strongest first: its own and `ui.locale`, each with its base language. */
function localesOf(locale: string | undefined, config?: UIMessagesConfig): readonly string[] {
	const fallback = canonicalLocale(config?.locale) ?? lastLocale
	const active = canonicalLocale(locale) ?? fallback
	return [...new Set([...localeChain(active), ...localeChain(fallback)])]
}

function merge(messages: UIMessages, layer: UIMessageOverrides | undefined): UIMessages {
	if (!layer) return messages
	return {
		feedback: { ...messages.feedback, ...layer.feedback },
		modal: { ...messages.modal, ...layer.modal },
		table: { ...messages.table, ...layer.table },
		select: { ...messages.select, ...layer.select },
		themeToggle: { ...messages.themeToggle, ...layer.themeToggle, labels: { ...messages.themeToggle.labels, ...layer.themeToggle?.labels } },
		page: { ...messages.page, ...layer.page },
		header: { ...messages.header, ...layer.header },
		footer: { ...messages.footer, ...layer.footer },
		drawer: { ...messages.drawer, ...layer.drawer },
		navigationTree: { ...messages.navigationTree, ...layer.navigationTree },
		navigationTabs: { ...messages.navigationTabs, ...layer.navigationTabs },
		settingsModal: { ...messages.settingsModal, ...layer.settingsModal },
		tour: { ...messages.tour, ...layer.tour },
		breadcrumb: { ...messages.breadcrumb, ...layer.breadcrumb },
		pageNavigation: { ...messages.pageNavigation, ...layer.pageNavigation },
		pageFeedback: { ...messages.pageFeedback, ...layer.pageFeedback },
		pagination: { ...messages.pagination, ...layer.pagination },
		tableOfContents: { ...messages.tableOfContents, ...layer.tableOfContents },
		language: { ...messages.language, ...layer.language },
		code: { ...messages.code, ...layer.code },
		diff: { ...messages.diff, ...layer.diff },
		markdownEditor: { ...messages.markdownEditor, ...layer.markdownEditor },
		commandPalette: { ...messages.commandPalette, ...layer.commandPalette },
		hint: { ...messages.hint, ...layer.hint },
		menu: { ...messages.menu, ...layer.menu },
		contextMenu: { ...messages.contextMenu, ...layer.contextMenu },
		menubar: { ...messages.menubar, ...layer.menubar },
		navigationMenu: { ...messages.navigationMenu, ...layer.navigationMenu },
		stat: { ...messages.stat, ...layer.stat },
		sparkline: { ...messages.sparkline, ...layer.sparkline },
		chart: { ...messages.chart, ...layer.chart },
		copyButton: { ...messages.copyButton, ...layer.copyButton },
		input: { ...messages.input, ...layer.input },
		formErrors: { ...messages.formErrors, ...layer.formErrors },
		colorInput: { ...messages.colorInput, ...layer.colorInput },
		numberInput: { ...messages.numberInput, ...layer.numberInput },
		composer: { ...messages.composer, ...layer.composer },
		dateRange: { ...messages.dateRange, ...layer.dateRange },
		resizable: { ...messages.resizable, ...layer.resizable },
		carousel: { ...messages.carousel, ...layer.carousel },
		calendar: { ...messages.calendar, ...layer.calendar },
		dateField: { ...messages.dateField, ...layer.dateField },
		datePicker: { ...messages.datePicker, ...layer.datePicker },
		dataTable: { ...messages.dataTable, ...layer.dataTable },
		blog: { ...messages.blog, ...layer.blog },
		sidebar: { ...messages.sidebar, ...layer.sidebar },
		accountSwitcher: { ...messages.accountSwitcher, ...layer.accountSwitcher },
		conversations: { ...messages.conversations, ...layer.conversations },
		splitView: { ...messages.splitView, ...layer.splitView },
		bubble: { ...messages.bubble, ...layer.bubble },
		message: { ...messages.message, ...layer.message },
		fileInput: { ...messages.fileInput, ...layer.fileInput },
		attachment: { ...messages.attachment, ...layer.attachment },
		trace: { ...messages.trace, ...layer.trace },
		steps: { ...messages.steps, ...layer.steps },
		messageScroller: { ...messages.messageScroller, ...layer.messageScroller },
		questionnaire: { ...messages.questionnaire, ...layer.questionnaire },
		textLink: { ...messages.textLink, ...layer.textLink },
	}
}

/**
 * The texts of a locale. Each layer overrides the previous one: Spanish, `ui.locale` and then the
 * locale of the document, each with its base language first and the texts of the package below those
 * of `ui.messages`, whose keys the module writes in canonical form. A locale that is not a valid tag
 * counts as absent: a document never fails over its language.
 */
export function resolveUIMessages(locale: string | undefined, config?: UIMessagesConfig): LocalizedUIMessages {
	const locales = localesOf(locale, config)
	let messages = spanish
	for (const tag of locales.toReversed()) messages = merge(merge(messages, own(builtinMessages, tag)), own(config?.messages, tag))
	return { ...messages, locale: locales[0]! }
}

function optional<T>(key: ContextKey<T>): T | undefined {
	try {
		return inject(key)
	} catch {
		return undefined
	}
}

/**
 * The texts for the current document, read once in the setup of a component. The locale of the
 * document never changes without a new document (a link to another language is a full navigation)
 * and comes from the URL or the configuration, so SSR and hydration choose the same texts.
 */
export function uiMessages(): LocalizedUIMessages {
	return resolveUIMessages(optional(i18nKey)?.locale, optional(uiMessagesKey))
}

/**
 * Los idiomas en los que UI busca los textos del documento, del que más manda al de reserva: el de `@meekojs/i18n`, el
 * de `ui.locale` y `es`, cada uno con su idioma base y sin repetir. Es para un paquete con componentes propios sobre UI,
 * que así elige sus textos con el mismo criterio. Llámalo durante el setup: el idioma no cambia sin otro documento, así
 * que el servidor y el navegador ven la misma lista.
 *
 * @returns Las etiquetas en su forma canónica; la primera es el idioma del documento y siempre hay una.
 * @example
 * ```ts
 * import { useUILocales } from '@meekojs/ui/runtime'
 *
 * const texts: Readonly<Record<string, string>> = { es: 'Guardar', en: 'Save' }
 * // Un documento en `pt-BR` con `ui.locale: 'en'`: ['pt-BR', 'pt', 'en', 'es'].
 * const locale = useUILocales().find((tag) => Object.hasOwn(texts, tag))
 * ```
 */
export function useUILocales(): readonly string[] {
	return [...new Set([...localesOf(optional(i18nKey)?.locale, optional(uiMessagesKey)), lastLocale])]
}

/**
 * The texts of any locale, for a component that speaks a language other than the document's: read the
 * configuration once in the setup and call the result with the locale. `translated` says whether that
 * locale has texts of its own, so the markup does not claim `lang` over a fallback.
 */
export function uiMessagesFor(): (locale: string) => { readonly messages: LocalizedUIMessages; readonly translated: boolean } {
	const config = optional(uiMessagesKey)
	return (locale) => {
		const tags = localeChain(canonicalLocale(locale) ?? '')
		return { messages: resolveUIMessages(locale, config), translated: tags.some((tag) => own(builtinMessages, tag) !== undefined || own(config?.messages, tag) !== undefined) }
	}
}

/** Fills the `{name}` placeholders of a text. */
export function fillMessage(template: string, values: Readonly<Record<string, string>>): string {
	return template.replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match)
}

/** What a searched <UISelect> or <UICombobox> announces: loading, nothing found or the count (singular or plural). */
export function selectStatusText(text: UIMessages['select'], status: SelectStatus): string {
	if (status.state === 'off') return ''
	if (status.state === 'loading') return text.loading
	if (status.state === 'empty') return text.empty
	return status.count === 1 ? text.resultOne : fillMessage(text.resultOther, { count: String(status.count) })
}

/** What `<UICommandPalette>` announces, to screen readers only, when it has results: how many (singular or plural). */
export function commandPaletteCountText(text: UIMessages['commandPalette'], count: number): string {
	return count === 1 ? text.resultOne : fillMessage(text.resultOther, { count: String(count) })
}

/** `{current}` and `{next}` of the `cycle` text of `<UIThemeToggle>`. */
export function themeCycleLabel(template: string, current: string, next: string): string {
	return template.replaceAll('{current}', () => current).replaceAll('{next}', () => next)
}

/** The notice of `<UICommandPalette>` for a status other than `ready`. */
export function commandPaletteStatusText(text: UIMessages['commandPalette'], status: 'idle' | 'loading' | 'ready' | 'empty' | 'unavailable', query: string): string {
	if (status === 'ready') return ''
	return text[status].replace('{query}', () => query)
}
