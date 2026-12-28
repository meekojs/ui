// Creating one of these is slow, and a table or a conversation asks for many of the same.
const remember = <Options extends object, Format>(create: (locale: string, options: Options) => Format) => {
	const known = new Map<string, Format>()
	return (locale: string, options: Options) => {
		const key = `${locale} ${JSON.stringify(options)}`
		const format = known.get(key) ?? create(locale, options)
		known.set(key, format)
		return format
	}
}

/** That of what does not say another one. */
export const DEFAULT_LOCALE = 'es'

export const numberFormat = remember((locale, options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options))

export const dateFormat = remember((locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options))

export const listFormat = remember((locale, options: Intl.ListFormatOptions) => new Intl.ListFormat(locale, options))

export const collator = remember((locale, options: Intl.CollatorOptions) => new Intl.Collator(locale, options))

export const pluralRules = remember((locale, options: Intl.PluralRulesOptions) => new Intl.PluralRules(locale, options))
