/** Tratamientos: cómo pinta un elemento con su tono. `plain` no pinta. */
export const variants = ['solid', 'soft', 'outline', 'ghost', 'surface', 'subtle', 'link', 'plain', 'glass'] as const
/** Colores semánticos y `auto`, el acento de la superficie en la que está el elemento. */
export const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto'] as const
/** Tamaños de un control. */
export const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
/** Radios del contorno. */
export const radii = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'full'] as const
/** Sombras. */
export const elevations = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const

export type UIVariant = (typeof variants)[number]
export type UIColor = (typeof colors)[number]
export type UISize = (typeof sizes)[number]
export type UIRadius = (typeof radii)[number]
export type UIElevation = (typeof elevations)[number]

/** Las props que comparten los componentes. Cada valor tiene su clase en `styles/shared/axes.css` y, el color, en `styles/tones.css`. */
export interface UILook {
	readonly variant?: UIVariant | undefined
	readonly color?: UIColor | undefined
	readonly size?: UISize | undefined
	readonly radius?: UIRadius | undefined
	readonly elevation?: UIElevation | undefined
}

/** El principio de la clase de cada prop. El color declara un tono: por eso su clase no se llama como la prop. */
const prefixes: Readonly<Record<keyof UILook, string>> = {
	variant: 'ui-variant-',
	color: 'ui-tone-',
	size: 'ui-size-',
	radius: 'ui-radius-',
	elevation: 'ui-elevation-',
}

/** Props de un componente en las que `look()` busca las de sus ejes; el resto no le importa. */
type LookSource<K extends PropertyKey> = { readonly [Key in K]?: unknown } | undefined

/**
 * Las clases de las props compartidas de un elemento: `ui-variant-soft ui-tone-neutral ui-radius-full`. De cada una gana
 * la de la instancia, después la de `ui.defaults` y al final la de `base`.
 *
 * @param props - Las props de la instancia.
 * @param defaults - `ui.defaults` del componente (`theme.defaults`).
 * @param base - Las props que admite el componente, con su valor por defecto; `undefined` si sin ella no lleva clase.
 * De aquí salen también los valores por defecto de `api.json`.
 * @example
 * ```ts
 * look(props, theme.defaults, { variant: 'soft', color: 'neutral', radius: 'full' })
 * ```
 */
export function look<const B extends UILook>(props: LookSource<keyof B>, defaults: LookSource<keyof B>, base: B): string {
	const classes: string[] = []
	for (const axis of Object.keys(base) as (keyof UILook & keyof B)[]) {
		const value = props?.[axis] ?? defaults?.[axis] ?? base[axis]
		if (value !== undefined) classes.push(`${prefixes[axis]}${String(value)}`)
	}
	return classes.join(' ')
}

/**
 * Las clases de todo lo que tiene el aspecto de un botón, sea `UIButton` o un `<a>` o un `<button>` propio de otro
 * componente. Le faltan las de sus props, que da {@link look}.
 */
export const buttonClass = 'ui-component ui-button ui-interactive ui-focus-ring'

/** Las clases del botón cuadrado y discreto, sólo con un icono, que abre el menú o vuelve atrás dentro de otro componente. */
export const quietIconButtonClass = (size: UISize = 'md'): string => `${buttonClass} ui-button--icon ${look({}, undefined, { variant: 'ghost', color: 'neutral', size, radius: 'md' })}`

/** Lo que pinta una superficie de color y lo que declara el contexto de su contenido, por tratamiento (`styles/surfaces.css`). */
const surfaceFamilies: Partial<Record<UIVariant, 'soft' | 'solid' | 'subtle'>> = { solid: 'solid', soft: 'soft', subtle: 'subtle', surface: 'subtle' }

/**
 * Las clases de una superficie que también es un tono: una card o un aviso con `color`. Su raíz (`root`) se pinta con
 * el tono y cada elemento que lleva su contenido (`content`) declara el contexto: así un botón `auto` o un campo de
 * dentro toman sus colores. Una neutra con fondo es la superficie neutra de la página, y las transparentes (`outline`,
 * `glass`, `plain`) dejan la de su alrededor.
 */
export function surfaceClasses(variant: UIVariant, color: UIColor | 'custom'): { readonly root: string | undefined; readonly content: string | undefined } {
	const family = surfaceFamilies[variant]
	if (!family) return { root: undefined, content: undefined }
	if (color === 'neutral' && family !== 'solid') return { root: 'ui-surface-neutral', content: undefined }
	return { root: `ui-paint-${family}`, content: `ui-context-${family}` }
}
