/** One of `UILocaleSwitcher`. */
export interface UILocale {
	/** As `lang` takes it: `es`, `pt-BR`. */
	code: string
	/** The same page in this language. With it, it is a link. */
	href?: string
	/** Its name, written in that language. */
	label: string
}

/** One of the two of `UISplitView`. */
export type UIPane = 'end' | 'start'
