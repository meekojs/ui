/**
 * The messages between a component page and its stage, an iframe of the same origin, so that media queries see the
 * width of the frame.
 */
export type StageMessage =
	/** The page asks for a new query: the stage repaints without reloading. */
	| { readonly type: 'playground:state'; readonly search: string }
	/** The stage is listening. */
	| { readonly type: 'playground:ready' }
	/** A component emitted an event, or changed a model. */
	| { readonly type: 'playground:event'; readonly name: string; readonly detail: string }
	| { readonly type: 'playground:model'; readonly name: string; readonly value: string | number | boolean }

/** A short, readable text of the argument of an event. */
export function describe(detail: unknown): string {
	if (detail === undefined) return ''
	if (typeof Event !== 'undefined' && detail instanceof Event) return detail.constructor.name
	if (typeof File !== 'undefined' && detail instanceof File) return `File "${detail.name}"`
	if (detail instanceof Error) return detail.message
	const text = JSON.stringify(detail, (_, value: unknown) => (typeof File !== 'undefined' && value instanceof File ? value.name : typeof value === 'function' ? undefined : value)) ?? String(detail)
	return text.length > 160 ? `${text.slice(0, 159)}…` : text
}

/** Parameters of the stage that are settings of the playground, not props. */
export const settingKeys = { theme: '_theme', width: '_width', direction: '_dir', view: '_view' } as const

export const stageWidths = { mobile: 390, tablet: 768, full: undefined } as const
