import type { ApiMember, CatalogEntry, ControlKind } from './catalog'
import type { Preset, PresetValue } from './presets'

export interface Control {
	/** Parameter of the URL: the name of the prop, or `m.<name>` for a model. */
	readonly key: string
	readonly name: string
	readonly kind: Exclude<ControlKind, 'none'>
	readonly model: boolean
	readonly required: boolean
	readonly type: string
	readonly description: string
	readonly options: readonly PresetValue[]
	/** What the component does without the prop, as its API writes it. */
	readonly componentDefault: string | undefined
	readonly automatic: boolean
	/** What the demo starts with; `undefined` leaves the prop out. */
	readonly initial: PresetValue | undefined
}

export type Values = Readonly<Record<string, PresetValue | undefined>>

/** The name a demo asks a model by: `model` for the unnamed one, `open` for `model:open`. */
const modelName = (member: ApiMember): string => member.name.replace(/^model:/, '')

/** The props that change the look go first and the classes last; the rest keep the order of the API. */
const first = ['variant', 'color', 'size', 'radius']
const rank = (control: Control): number => (control.model ? 0 : first.includes(control.name) ? 1 + first.indexOf(control.name) : control.name === 'class' ? 10 : 9)

export function controlsOf(component: CatalogEntry, preset: Preset): readonly Control[] {
	const control = (member: ApiMember, model: boolean): Control | undefined => {
		if (!member.control || member.control === 'none' || preset.wired?.includes(member.name)) return undefined
		const name = model ? modelName(member) : member.name
		return {
			key: model ? `m.${name}` : name,
			name,
			kind: member.control,
			model,
			required: member.required ?? false,
			type: member.type ?? '',
			description: member.description ?? '',
			options: member.options ?? [],
			componentDefault: member.default,
			// A boolean that the component decides by itself, such as the legend of a chart: a switch cannot show it.
			automatic: member.control === 'boolean' && member.default === undefined && /por defecto/i.test(member.description ?? ''),
			initial: (model ? preset.models : preset.values)?.[name],
		}
	}
	const controls = [...component.models.map((member) => control(member, true)), ...component.props.map((member) => control(member, false))].filter((item) => item !== undefined)
	return controls.sort((a, b) => rank(a) - rank(b))
}

/** The value of a parameter of the URL; `undefined` when the text does not fit the control. */
export function parseValue(control: Control, raw: string): PresetValue | undefined {
	if (control.kind === 'boolean') return raw === '1' ? true : raw === '0' ? false : undefined
	if (control.kind === 'number') return raw === '' || Number.isNaN(Number(raw)) ? undefined : Number(raw)
	if (control.kind === 'select') return control.options.find((option) => String(option) === raw)
	// An empty text is a value only where the demo writes one: elsewhere it is the same as no prop.
	return raw === '' && control.initial === undefined ? undefined : raw
}

export const serializeValue = (value: PresetValue): string => (typeof value === 'boolean' ? (value ? '1' : '0') : String(value))

/** Every control with its value: the one of the URL, or the one the demo starts with. */
export function readState(controls: readonly Control[], params: URLSearchParams): { readonly values: Values; readonly models: Values } {
	const values: Record<string, PresetValue | undefined> = {}
	const models: Record<string, PresetValue | undefined> = {}
	for (const control of controls) {
		const raw = params.get(control.key)
		const value = raw === null ? control.initial : parseValue(control, raw)
		if (control.model) models[control.name] = value
		else values[control.name] = value
	}
	return { values, models }
}
