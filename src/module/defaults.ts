// What `ui.defaults` accepts for each component: `class`, the parts of its `ui` and the props that take an application
// default. Those props come from the `info.ts` of the component; its parts and the values of each prop, from `api.json`.
// It runs only in Node, when the module loads: the components read the validated defaults, so the browser does not get
// every value.
import { readFileSync } from 'node:fs'

import type { UIDefaults } from '../app/types/config'

import { defaultProps } from './default-props.generated'
import { distDir } from './paths'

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
		if (!Object.hasOwn(defaultProps, component)) throw new TypeError(`ui: unknown defaults component ${component}; use one of ${list(Object.keys(defaultProps))}`)
		const { props, parts = [] } = componentApi(component)
		const name = `defaults.${component}`
		plainObject(settings, name)
		const choices = Object.fromEntries(defaultProps[component]!.map((prop) => [prop, props.find(({ name: known }) => known === prop)!.options!]))
		const slots = parts.map((part) => part.name)
		const hasClass = props.some((prop) => prop.name === 'class')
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
