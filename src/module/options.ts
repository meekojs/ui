import type { UIMessageOverrides, UIMessages, UIMessagesConfig } from '../app/types/messages'

import { spanish } from '../app/messages/es'

/**
 * Lo que una aplicación cambia del aspecto. Los demás colores y medidas son variables CSS, y se cambian en la hoja de
 * estilos de la aplicación: `:root { --color-border: … }`.
 *
 * @since 5.0.0 sólo estos tres; los demás pasan a ser variables CSS.
 */
export interface UITokens {
	/** La fuente de la interfaz (`--font-sans`), si la aplicación ya la declara. Con {@link UIOptions.fonts} también se sirve. */
	readonly font?: string
	/** La fuente del código (`--font-mono`), si la aplicación ya la declara. */
	readonly fontMono?: string
	/**
	 * El color de la marca (`--color-primary`), cualquier color CSS. Lo llevan la acción principal, lo elegido, lo que avanza
	 * y los enlaces de un texto; el color de lo que va encima se calcula de él. Sin marca son negros o blancos.
	 */
	readonly primary?: string
}

/** Un paquete de Fontsource instalado en la aplicación, por papel: `{ sans: '@fontsource-variable/open-sans' }`. */
export interface UIFonts {
	/** La del código. Sin ella es la del sistema. */
	readonly mono?: string
	/** La de la interfaz. Sin ella es Geist. */
	readonly sans?: string
}

/**
 * Las opciones de `ui` en `meeko.config.ts`.
 *
 * @example
 * ```ts
 * export default defineMeekoConfig({
 * 	modules: ['@meekojs/icon', '@meekojs/ui'],
 * 	ui: { tokens: { primary: '#3d63dd' } },
 * })
 * ```
 */
export interface UIOptions {
	readonly fonts?: UIFonts
	/** El idioma de los textos de las piezas si la aplicación no usa `@meekojs/i18n`, y el de reserva si lo usa. `es` por defecto. */
	readonly locale?: string
	/** Los textos de las piezas, por idioma: se escriben sólo los que cambian. */
	readonly messages?: Readonly<Record<string, UIMessageOverrides>>
	readonly tokens?: UITokens
}

const tokenVariables = { font: '--font-sans', fontMono: '--font-mono', primary: '--color-primary' } as const satisfies Record<keyof UITokens, string>

/** What an app may still have from the version 4, and what to do with it. */
const removed: Readonly<Record<string, string>> = {
	base: 'the pieces need the reset of the package',
	defaults: 'write the prop where the component is used, or a component of your own around it',
	merge: 'the classes of a component are not merged',
}

function object(value: unknown, name: string): asserts value is Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`ui: ${name} must be an object`)
}

/** `EN` is `en`, and `pt-br` is `pt-BR`; `undefined` if it is not a language. */
export const canonicalLocale = (locale: unknown): string | undefined => {
	try {
		return typeof locale === 'string' && locale ? Intl.getCanonicalLocales(locale)[0] : undefined
	} catch {
		return undefined
	}
}

const pluralCases = new Set(['few', 'many', 'one', 'other', 'two', 'zero'])

type Tree = { readonly [key: string]: string | Tree }

/** The same keys as the texts in Spanish, at any depth. A plural has the cases of its language, and `other` always. */
const validateTexts = (given: unknown, known: Tree, name: string): void => {
	object(given, name)
	const isPlural = typeof known.other === 'string'
	if (isPlural && given.other === undefined) throw new TypeError(`ui: ${name} needs the case "other"`)
	for (const [key, value] of Object.entries(given)) {
		const place = `${name}.${key}`
		if (isPlural ? !pluralCases.has(key) : !Object.hasOwn(known, key)) throw new TypeError(`ui: unknown message ${place}`)
		const text = isPlural ? '' : known[key]!
		if (typeof text !== 'string') validateTexts(value, text, place)
		else if (typeof value !== 'string' || !value.trim()) throw new TypeError(`ui: ${place} must be a non-empty string`)
	}
}

const validateMessages = (messages: unknown): void => {
	object(messages, 'messages')
	const seen = new Set<string>()
	for (const [locale, texts] of Object.entries(messages)) {
		const canonical = canonicalLocale(locale)
		if (!canonical) throw new TypeError(`ui: invalid locale ${locale} in messages`)
		// `EN` and `en` are one language: only one of them could win.
		if (seen.has(canonical)) throw new TypeError(`ui: locale ${canonical} is repeated in messages`)
		seen.add(canonical)
		validateTexts(texts, spanish, `messages.${locale}`)
	}
}

const validateTokens = (tokens: unknown): void => {
	object(tokens, 'tokens')
	for (const [name, value] of Object.entries(tokens)) {
		if (!Object.hasOwn(tokenVariables, name)) throw new TypeError(`ui: unknown token ${name}: since 5.0 it is a CSS variable, in the stylesheet of the app; see MIGRATION.md`)
		if (typeof value !== 'string' || !value.trim() || /[;{}\r\n]/.test(value)) throw new TypeError(`ui: invalid CSS value for tokens.${name}`)
	}
}

const validateFonts = (fonts: unknown, tokens: UITokens = {}): void => {
	object(fonts, 'fonts')
	for (const [role, name] of Object.entries(fonts)) {
		if (role !== 'mono' && role !== 'sans') throw new TypeError(`ui: unknown font fonts.${role}; use "sans" or "mono"`)
		if (typeof name !== 'string' || !/^@fontsource(?:-variable)?\/[a-z0-9-]+$/.test(name)) throw new TypeError(`ui: fonts.${role} must be a package of Fontsource, such as "@fontsource-variable/open-sans"`)
		const token = role === 'sans' ? 'font' : 'fontMono'
		if (tokens[token] !== undefined) throw new TypeError(`ui: fonts.${role} and tokens.${token} set the same font; keep one`)
	}
}

/** Before writing CSS with them, or sending them to the browser. */
export const validateOptions = (options: UIOptions): void => {
	object(options as unknown, 'options')
	for (const key of Object.keys(options)) {
		if (Object.hasOwn(removed, key)) throw new TypeError(`ui: ${key} no longer exists since 5.0: ${removed[key]}; see MIGRATION.md`)
		if (!['fonts', 'locale', 'messages', 'tokens'].includes(key)) throw new TypeError(`ui: unknown option ${key}`)
	}
	if (options.locale !== undefined && !canonicalLocale(options.locale)) throw new TypeError('ui: locale must be a language tag such as "en" or "pt-BR"')
	if (options.messages !== undefined) validateMessages(options.messages)
	if (options.tokens !== undefined) validateTokens(options.tokens)
	if (options.fonts !== undefined) validateFonts(options.fonts, options.tokens)
}

/** What the browser and the server need to choose the texts. */
export const messagesConfig = ({ locale, messages }: UIOptions): UIMessagesConfig => ({ ...(locale === undefined ? {} : { locale }), ...(messages === undefined ? {} : { messages }) })

/** The variables that the tokens set, after those of the package and before the sheet of the app. */
export const tokenStyles = (tokens: UITokens = {}): string => {
	const entries = Object.entries(tokens) as Array<[keyof UITokens, string]>
	return entries.length ? `\n:root {\n${entries.map(([name, value]) => `\t${tokenVariables[name]}: ${value};`).join('\n')}\n}\n` : ''
}

export type { UIMessageOverrides, UIMessages }
