import type { UIRadius } from '../../../lib/theme/look'
import type { UINavigationLink } from '../../../types/navigation'
import type { UIParts } from '../../../types/theme'
import type { UIBadgeColor } from '../Badge/types'

/**
 * Una pestaña de `<UINavigationTabs>`: un enlace con un contador opcional junto al texto.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const item: UINavigationTabsItem = { label: 'Traducidas', href: '/translations?status=translated', badge: '12', badgeColor: 'success', badgeDot: true }
 * ```
 */
export type UINavigationTabsItem = UINavigationLink & {
	/** Contador o dato breve, en un `<UIBadge>` junto al texto. */
	readonly badge?: string
	/** Color del contador; `"neutral"` por defecto. */
	readonly badgeColor?: UIBadgeColor
	/** Añade el punto de color al contador. */
	readonly badgeDot?: boolean
}

/**
 * Enlaces entre las secciones de una zona, con aspecto de pestañas: cada uno lleva a otra URL. Para cambiar de vista
 * sin salir de la página, `UITabs`; para elegir una opción en un formulario, `<UIRadioGroup layout="segmented">` o
 * `UISegmentedControl`.
 *
 * `layout="underline"` es una fila subrayada con un indicador que se desplaza con CSS; donde no hay anchor positioning,
 * el enlace actual se marca solo. `layout="segmented"` da a la fila forma de control segmentado, para filtros en la
 * URL, sin indicador, así que varias filas conviven sin repetir su View Transition. En una pantalla estrecha la fila se
 * desplaza en horizontal. El evento `select` permite filtrar sin navegar con `event.preventDefault()`.
 *
 * **Accesibilidad.** Es un `<nav>` con enlaces, no un `tablist`: se recorre con el tabulador. Su nombre es `label` o,
 * sin él, el de los mensajes de UI. El enlace actual lleva `aria-current="page"` y el contador forma parte del nombre
 * del enlace.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UINavigationTabs bind:items="[{ label: 'Hoy', to: '/metrics' }, { label: 'Mes', to: '/metrics/month' }]" current="/metrics" />
 * <UINavigationTabs layout="segmented" label="Rango" bind:items="[{ label: '7 días', href: '?days=7', current: true }]" />
 * ```
 */
export type UINavigationTabsProps = UIParts<'base' | 'link' | 'indicator'> & {
	/**
	 * Los enlaces, en orden: cada uno con su `label`, su destino (`to` o `href`) y, si quieres, un contador (`badge`).
	 */
	readonly items: readonly UINavigationTabsItem[]
	/**
	 * Disposición: una fila subrayada (`underline`, por defecto) o un control segmentado (`segmented`).
	 *
	 * @since 1.12.0 sustituye a `variant`, que queda para el tratamiento visual del catálogo.
	 */
	readonly layout?: 'underline' | 'segmented'
	/**
	 * Radio de la pista de `layout="segmented"`, de `none` a `full`, que heredan los enlaces; `"lg"` por defecto.
	 *
	 * @since 1.18.0
	 */
	readonly radius?: UIRadius
	/**
	 * Ruta actual, para marcar con `aria-current="page"` el enlace con ese `href`; los enlaces con `to` siguen la ruta
	 * activa.
	 */
	readonly current?: string
	/** Nombre accesible de la navegación (`aria-label`), en lugar del de los mensajes de UI. */
	readonly label?: string
	/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
	readonly class?: string
}
