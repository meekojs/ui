// What `ui.defaults` accepts for each component: `class`, the parts of its `ui` and the props that take an application
// default. The parts and the values of each prop come from `api.json`, generated from the sources. It runs only in Node,
// when the module loads: the components read the validated defaults, so the browser does not get every value.
import { readFileSync } from 'node:fs'

import type { UIDefaults } from '../app/types/config'

import { distDir } from './paths'

/** The props of a component that take an application default: the same keys as those of `UIDefaults`. */
type Choice<K extends keyof UIDefaults> = Exclude<keyof NonNullable<UIDefaults[K]>, 'class' | 'ui'>

const choiceProps = {
	accordion: ['layout'],
	accountSwitcher: [],
	alert: [],
	aspectRatio: ['radius'],
	attachment: ['orientation', 'size'],
	attachmentGroup: ['layout'],
	avatar: ['size', 'variant', 'color', 'radius'],
	badge: ['variant', 'color', 'radius'],
	barList: ['color', 'size', 'variant'],
	breadcrumb: [],
	bubble: ['variant', 'align'],
	bubbleGroup: ['align'],
	button: ['variant', 'color', 'size', 'radius'],
	buttonGroup: [],
	calendar: [],
	card: ['density', 'variant', 'color', 'radius', 'elevation', 'padding', 'actionsWrap'],
	carousel: ['orientation'],
	chart: ['size'],
	checkbox: ['size'],
	code: ['variant', 'color', 'size'],
	codeBlock: [],
	colorInput: ['size'],
	combobox: ['variant', 'color', 'size', 'radius'],
	commandPalette: [],
	composer: ['size', 'radius'],
	container: [],
	contextMenu: [],
	conversations: [],
	copyButton: ['variant', 'color', 'size', 'radius'],
	dateField: [],
	datePicker: ['size'],
	dataTable: [],
	dateRange: ['size'],
	descriptionList: [],
	diff: [],
	disclosure: [],
	drawer: [],
	empty: [],
	field: ['width'],
	fieldGroup: ['gap'],
	fileInput: [],
	footer: [],
	formErrors: [],
	header: ['menuMode'],
	hint: [],
	hoverCard: [],
	iconButton: ['variant', 'color', 'size', 'radius'],
	inputGroup: [],
	input: ['variant', 'color', 'size', 'radius'],
	inputOtp: ['size'],
	kbd: ['size'],
	blogArticle: [],
	blogPosts: ['layout'],
	pageFeedback: [],
	postMeta: [],
	item: ['variant', 'size'],
	itemGroup: ['layout'],
	layoutAuth: [],
	layoutBlog: [],
	layoutChat: [],
	layoutDashboard: ['align'],
	layoutDefault: [],
	layoutDocs: [],
	layoutLanding: [],
	link: ['variant', 'color', 'size', 'radius'],
	linkCard: ['variant', 'color', 'radius', 'elevation'],
	localeSuggestion: [],
	localeSwitcher: [],
	markdownEditor: [],
	marker: ['variant'],
	menu: [],
	menubar: [],
	message: ['align'],
	messageScroller: ['position', 'maxHeight'],
	modal: [],
	navigationMenu: [],
	navigationTabs: ['radius'],
	navigationTree: [],
	numberInput: ['size'],
	page: [],
	pageHeader: [],
	pageNavigation: [],
	pagination: [],
	popover: [],
	prose: [],
	progress: ['color', 'size', 'variant'],
	questionnaire: [],
	radioGroup: ['radius'],
	resizable: ['orientation'],
	scrollArea: ['orientation', 'maxHeight'],
	section: [],
	sectionHeader: [],
	segmentedControl: ['radius', 'size'],
	select: ['variant', 'color', 'size', 'radius'],
	separator: [],
	settingsModal: [],
	sidebar: [],
	skeleton: [],
	slider: ['size'],
	sparkline: [],
	spinner: ['size', 'color'],
	splitView: [],
	stat: [],
	statusDot: ['color', 'size'],
	steps: ['color', 'orientation', 'size', 'variant'],
	switch: ['size'],
	table: ['density'],
	tableOfContents: [],
	tabs: [],
	text: [],
	textarea: ['variant', 'color', 'size', 'radius'],
	textLink: ['color', 'underline'],
	themeToggle: ['variant', 'color', 'size', 'radius'],
	toast: [],
	toggle: ['variant', 'color', 'size', 'radius'],
	toggleGroup: ['variant', 'color', 'size', 'radius'],
	tooltip: [],
	tour: [],
	trace: [],
} satisfies { readonly [K in keyof Required<UIDefaults>]: readonly Choice<K>[] }

const list = (values: readonly unknown[]): string => values.join(', ')

function plainObject(value: unknown, name: string): asserts value is Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`ui: ${name} must be an object`)
}

function classes(value: unknown, name: string): void {
	if (typeof value !== 'string' || !value.trim()) throw new TypeError(`ui: ${name} must be a non-empty string of classes`)
}

/** What the API of the package says about a component, in the parts that this module reads. */
interface ComponentApi {
	readonly props: readonly { readonly name: string; readonly options?: readonly unknown[] }[]
	readonly parts?: readonly { readonly name: string }[]
}

let api: Readonly<Record<string, ComponentApi>> | undefined
/** The API of a component from `api.json`, by its key here: `inputOtp` is `UIInputOTP`. */
function componentApi(name: string): ComponentApi {
	api ??= Object.fromEntries(Object.entries((JSON.parse(readFileSync(new URL('../api.json', distDir), 'utf8')) as { readonly components: Readonly<Record<string, ComponentApi>> }).components).map(([component, entry]) => [component.toLowerCase(), entry]))
	return api[`ui${name.toLowerCase()}`]!
}

/** Valida `ui.defaults`: componentes, claves, slots de `ui` y valores, con un error que dice qué se admite. */
export function validateDefaults(defaults: unknown): void {
	plainObject(defaults, 'defaults')
	for (const [component, settings] of Object.entries(defaults)) {
		if (!Object.hasOwn(choiceProps, component)) throw new TypeError(`ui: unknown defaults component ${component}; use one of ${list(Object.keys(choiceProps))}`)
		const { props, parts = [] } = componentApi(component)
		const name = `defaults.${component}`
		plainObject(settings, name)
		const choices = Object.fromEntries(choiceProps[component as keyof typeof choiceProps].map((prop) => [prop, props.find(({ name: known }) => known === prop)!.options!]))
		const slots = parts.map((part) => part.name)
		const hasClass = component !== 'toast'
		for (const [key, value] of Object.entries(settings)) {
			if (value === undefined) continue
			if (key === 'class' && hasClass) {
				classes(value, `${name}.class`)
			} else if (key === 'ui' && slots.length) {
				plainObject(value, `${name}.ui`)
				for (const [slot, slotClasses] of Object.entries(value)) {
					if (!slots.includes(slot)) throw new TypeError(`ui: unknown slot ${slot} in ${name}.ui; its slots are ${list(slots)}`)
					if (slotClasses !== undefined) classes(slotClasses, `${name}.ui.${slot}`)
				}
			} else if (Object.hasOwn(choices, key)) {
				if (!choices[key]!.includes(value)) throw new TypeError(`ui: invalid ${name}.${key}; use one of ${list(choices[key]!)}`)
			} else {
				const accepted = [...(hasClass ? ['class'] : []), ...(slots.length ? ['ui'] : []), ...Object.keys(choices)]
				throw new TypeError(`ui: unknown option ${name}.${key}; ${component} accepts ${list(accepted)}`)
			}
		}
	}
}

/**
 * Una copia de `ui.defaults` ya validados con sólo lo que llega al cliente: objetos planos de textos, sin
 * claves `undefined` ni componentes vacíos.
 */
export function normalizeDefaults(defaults: UIDefaults): UIDefaults {
	const copy = (value: object): Record<string, unknown> => {
		const result: Record<string, unknown> = {}
		for (const [key, entry] of Object.entries(value)) {
			if (entry === undefined) continue
			const next = typeof entry === 'object' && entry !== null ? copy(entry) : entry
			if (typeof next !== 'object' || Object.keys(next as object).length) result[key] = next
		}
		return result
	}
	return copy(defaults) as UIDefaults
}
