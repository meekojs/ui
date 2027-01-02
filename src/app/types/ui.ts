import type { IconName } from '@meekojs/icon'
import type { ReadonlySignal } from '@meekojs/meeko'
import type { Form, FormField, RouteId, StaticRouteId } from '@meekojs/meeko/framework'

/** A button, for who only knows what it says and what it does. */
export interface UIAction {
	label: string
	run: () => void
}

/** One of `UIBreadcrumb`. The last one is the page where you are, and does not need an address. */
export interface UIBreadcrumbItem {
	href?: string
	label: string
}

/** One of `UICommandPalette`: it goes to a page, or does something. */
export type UICommand = Omit<UIDescribedOption, 'value'> & ({ href: string; run?: never; to?: never } | { href?: never; run: () => void; to?: never } | { href?: never; run?: never; to: StaticRouteId })

/** What `UICommandPalette` asks a server. The signal says that the answer is of no use any more. */
export type UICommandSearch = (query: string, signal: AbortSignal) => PromiseLike<readonly UICommand[] | { more?: boolean; options: readonly UICommand[] }>

/** What `useConfirm` asks. */
export interface UIConfirmOptions {
	cancelLabel?: string
	/** What it does, as in the button that asked: `Eliminar`, and not `Aceptar`. */
	confirmLabel: string
	/** It cannot be undone: its button is red, and the focus starts in the other one. */
	danger?: boolean
	description?: string
	/** When `run` fails. As a function it takes the failure, to say why: `(failure) => errorMessage(failure, 'No se pudo archivar')`. */
	errorText?: string | ((failure: unknown) => string)
	/**
	 * It is done with the question still there, which says that it is busy. If it fails, it can be tried again. Going to
	 * another page is for after the answer: until then it holds the page. A failure goes to `reportError`, except a 4xx of
	 * `api` or `rpc`, which is the server saying no.
	 */
	run?: () => PromiseLike<unknown>
	title: string
}

/** What `UIField` gives to its control. */
export interface UIControlAttributes {
	id: string
	'aria-describedby': string | undefined
	'aria-invalid': 'true' | undefined
	'aria-label': string | undefined
	/** Only for a `group`: a label of the browser names one control. */
	'aria-labelledby': string | undefined
	name: string | undefined
}

/** One of some options. Among numbers, `null` is that nothing is chosen, as in UINumberInput. */
export type UIChosen<T> = T | (T extends number ? null : never)

/** The value of a select: one option or, with `multiple`, a list of them. Its type is that of the options: with that of a single value too, a list would leave out the ones that are not chosen. */
export type UIChoice<T, M extends boolean> = M extends true ? readonly T[] : NoInfer<UIChosen<T>>

export type UIDataBorder = 'all' | 'bottom' | 'left' | 'none' | 'right' | 'top' | 'x' | 'y'

/** A date that is chosen by its name in UIDateInput. */
export interface UIDateShortcut {
	label: string
	/** The value it gives, from today: `2026-12-21/2026-12-27`. */
	value: (today: string) => string
}

/** What a dialog needs of a form of `useForm`: it fills it in before it opens, asks before losing what was written, and empties it once it is gone. */
export interface UIDialogForm<T> extends Pick<Form<unknown, unknown>, 'dirty' | 'submitted'>, UIFormState {
	/** What it has now is what is saved. */
	commit?: () => void
	load: (values: T & {}) => void
	reset: () => void
}

/** What `UIFormErrors` needs of a form of `useForm`, whatever its fields are. */
export interface UIFormErrorsState extends Pick<Form<unknown, unknown>, 'pending' | 'submitCount'> {
	errors: ReadonlySignal<Readonly<Record<string, string | undefined>>>
	/** As a method, or TypeScript would not take one that only knows the names of its own fields. */
	field(path: string): { id: string }
}

/** A field of `useForm`, also one that can be missing, as with `v.optional(v.boolean(), false)`, or `null`, as with `v.nullable(v.string())`: it is shown empty. */
export type UIFormField<T> = FormField<T | null | undefined> | FormField<T | null> | FormField<T | undefined> | FormField<T>

/** What `UIForm` needs of a form of `useForm`, whatever its fields are. */
export type UIFormState = Pick<Form<unknown, unknown>, 'csrfToken' | 'error' | 'formAttrs' | 'pending' | 'submit'>

/** What is shown of a file: one that was just chosen, which is a `File`, or one that is already in the server. */
export interface UIFile {
	name: string
	/** In bytes. */
	size?: number
	type?: string
	/** Where it can be opened. */
	url?: string
}

/** How a file is on its way to the server. Without one, it has not left yet. */
export interface UIFileState {
	/** Why it did not get there. */
	error?: string
	isSent?: boolean
	/** From 0 to 100, or `null` while it is not known. */
	progress?: null | number
}

/** One of `UIDescriptionList`. */
export interface UIDescription<K extends string = string> {
	/** With a button that copies the value. */
	copyable?: boolean
	/** Under the value. */
	description?: string
	/** What tells it from the others, and the name of its snippet: `value-state`. */
	key: K
	label: string
	/** Without one, it says that there is none. */
	value?: null | number | string | undefined
}

/** A page of the app, or any address: that of a route with `params`, or of another site. */
export type UILinkItem = (Omit<UINavItem, 'href' | 'to'> & { href: string; to?: never }) | UINavItem

export interface UIFooterGroup {
	items: readonly UILinkItem[]
	title: string
}

export type UIHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

/** One that says more than its name, in UIRadioGroup, UICheckboxGroup and UICommandPalette. */
export interface UIDescribedOption<T extends UIOptionValue = string> extends UIOption<T> {
	/** Its help. */
	description?: string
}

/** What an option stands for: a text, or the number of a row of a database. `null` is that there is none. */
export type UIOptionValue = null | number | string

export interface UIOption<T extends UIOptionValue = string> {
	disabled?: boolean
	/** The title it is under, in a list with a search. */
	group?: string
	/** What it is also found by in a UICombobox, such as another name. */
	keywords?: string
	label: string
	value: T
}

/** With `UILinkItem`, its links can also be any address. */
export interface UINavGroup<T extends UILinkItem = UINavItem> {
	items: readonly (T | UINavSubmenu<T>)[]
	title?: string
}

/** Several pages under one name, which opens and closes them. In a UISidebar with only its icons, they open in a menu beside it. */
export interface UINavSubmenu<T extends UILinkItem = UINavItem> {
	/** Only one level. Without icons: with one each, those of the menu would not stand out. */
	children: readonly T[]
	/** As that of UINavItem. A UISidebar with `collapsible` needs it. */
	icon?: IconName
	label: string
	/** With `false`, closed it does not say the sum of the `count` of its pages. */
	sumCounts?: boolean
}

/** How UIPopover lines up with its button. */
export type UIPopoverAlign = 'center' | 'end' | 'start'

export type UIPopoverSide = 'bottom' | 'left' | 'right' | 'top'

/** One of `UINotifications`. */
export interface UINotification {
	/** Under its title. */
	description?: string
	/** It goes somewhere, and its row is then a link. Without it, its row is a button. */
	href?: string
	/** Its name goes also in `icon.include` of `meeko.config.ts`, because it is not written in a template. */
	icon?: IconName
	/** What tells it from the others. */
	id: number | string
	read: boolean
	/** The color of its icon and, without `icon`, its drawing. Its text has to say it too. */
	status?: UIStatus
	/** When it happened: an ISO date or milliseconds. */
	time?: number | string
	title: string
}

export interface UINavItem {
	/** Something short at its end, in a UISidebar and in the drawer: `Nuevo`, or how many there are. */
	badge?: string
	/**
	 * How many of what it has are waiting for an answer, such as orders to confirm. While it is more than 0 it is seen in
	 * place of `badge`, and a closed submenu says the sum of those of its pages.
	 */
	count?: number
	/** It is marked only in its own page, and not in those that are under it: for the start of a dashboard, which has all the others under it. */
	exact?: boolean
	href?: never
	/** For a UISidebar and its drawer. Its name goes also in `icon.include` of `meeko.config.ts`, because it is not written in a template. */
	icon?: IconName
	label: string
	/**
	 * Other routes that also mark it, with the pages under them: `/orders/[id]`, which is reached from the clients. With
	 * `exact`, only those routes.
	 */
	match?: RouteId | readonly RouteId[]
	to: StaticRouteId
}

/** One of `UITableOfContents`. */
export interface UITableOfContentsItem {
	id: string
	label: string
	/** That of its title: what is under the first level goes further in. */
	level?: UIHeadingLevel
}

/** One value in a narrow screen, such as that of a phone, and another from 48rem on. */
export interface UIByWidth<T> {
	narrow: T
	wide: T
}

/** One of `UITable`, for a property of its rows. */
export type UITableColumn<T extends object> = {
	[K in Extract<keyof T, string>]: {
		/** Its text, when it is not the value as it is. */
		format?: (value: T[K], row: T) => string
		/** It says which row it is. Without any, it is the first one. */
		isRowHeader?: boolean
		key: K
		label: string
		/** At the end and in one line, so the digits of all the rows are one over another. */
		numeric?: boolean
		/** With a function, by what it gives: the order of a state is not that of its name. */
		sortable?: ((row: T) => UITableValue) | boolean
		/** Any length of CSS, or one for a phone and another from 48rem on. It never gets narrower, and the same while it loads. */
		width?: string | UIByWidth<string>
	}
}[Extract<keyof T, string>]

export type UITableDirection = 'asc' | 'desc'

export interface UITableSort<T extends object> {
	direction: UITableDirection
	key: Extract<keyof T, string>
}

/** What rows can be sorted by. */
export type UITableValue = boolean | Date | null | number | string | undefined

/** From the first one to the last one. */
export type UIRange = readonly [from: number, to: number]

/** The value of a UISlider: a number or, with `range`, a pair. */
export type UISliderValue<R extends boolean> = R extends true ? UIRange : number

/** One of `UISteps`. */
export interface UIStep {
	description?: string
	label: string
}

/** How something is. `neutral` is for what has not started, among others that do have a color. */
export type UIStatus = 'danger' | 'info' | 'neutral' | 'success' | 'warning'

export interface UIToastEntry extends UIToastOptions {
	id: number
	/** What it still has to be there. It is the same object when it goes to another place. */
	clock: { remaining: number }
	isLeaving: boolean
	/** From the page to a dialog, or back. */
	isMoved: boolean
}

/** Where the notices of `useToast` come out. */
export type UIToastPlace = 'bottom' | 'bottom-left' | 'bottom-right' | 'top' | 'top-left' | 'top-right'

/** What `useToast().add` takes. */
export interface UIToastOptions {
	/** What can still be done about it, such as undoing it. It closes the notice. */
	action?: UIAction
	description?: string
	/** In milliseconds. `Infinity` keeps it until it is closed. By default, 5 seconds, and 10 with an action or an error. */
	duration?: number
	/** Without one it has no icon. */
	status?: Extract<UIStatus, 'danger' | 'success'>
	title: string
}

export type UIVariant = 'default' | 'ghost' | 'inverted' | 'page'
