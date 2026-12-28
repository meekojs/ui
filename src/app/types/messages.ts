import type { spanish } from '../messages/es'

/** A text for each case that the language has: English and Spanish only use `one` and `other`. */
export type UIPlural = { readonly [Case in Intl.LDMLPluralRule]?: string } & { readonly other: string }

type Texts<T> = { readonly [Key in keyof T]: T[Key] extends string ? string : T[Key] extends { other: string } ? UIPlural : Texts<T[Key]> }

type PartOf<T> = { readonly [Key in keyof T]?: T[Key] extends string ? string : PartOf<T[Key]> }

/** All that the pieces say by themselves. A prop or a snippet always wins. */
export type UIMessages = Texts<typeof spanish>

/** What an app says in another way, or in another language: any part, and the rest stays. */
export type UIMessageOverrides = PartOf<UIMessages>

export interface UIMessagesConfig {
	/** That of the app without `i18n`, and the one that is read when that of the page has no text. */
	locale?: string
	/** By language: `{ en: { table: { … } }, pt: { … } }`. */
	messages?: Readonly<Record<string, UIMessageOverrides>>
}

/** The texts of a language, and how it writes its numbers. */
export interface UITexts {
	/** With its values in place of each `{name}`. */
	fill: (text: string, values: Readonly<Record<string, string>>) => string
	locale: string
	messages: UIMessages
	/** As `formatNumber`. */
	number: (value: number, decimals?: number, least?: number) => string
	/** The text for that number, with it in place of `{count}`. */
	plural: (text: UIPlural, count: number, values?: Readonly<Record<string, string>>) => string
}
