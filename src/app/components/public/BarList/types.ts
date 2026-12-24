import type { ElementAttributes } from '@meekojs/meeko'
import type { RouteId } from '@meekojs/meeko/framework'

import type { UIColor } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Color de las barras de una lista: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la superficie en la que está. */
export type UIBarListColor = UIColor
/** Altura de las barras de una lista: `sm`, `md` o `lg`. */
export type UIBarListSize = 'sm' | 'md' | 'lg'
/** Tratamiento de las barras de una lista: `solid` o `soft`. */
export type UIBarListVariant = 'solid' | 'soft'

/**
 * Fila de una `<UIBarList>`. Con `to` o `href`, la etiqueta es un enlace.
 *
 * @since 2.4.0
 * @example `const item: UIBarListItem = { key: 'direct', label: 'Directo', value: 4200, note: 'Sin campaña' }`
 */
export interface UIBarListItem {
	/** Identificador único de la fila dentro de la lista. */
	readonly key: string
	/** Nombre de la fila. */
	readonly label: string
	/** Cantidad de la fila. Un valor que no es finito o es negativo dibuja la barra vacía, y se escribe como `—` si no es finito. */
	readonly value: number
	/** Texto de apoyo bajo la etiqueta y el valor. */
	readonly note?: string
	/** Ruta de la aplicación a la que enlaza la etiqueta, con `<MeekoLink>`. */
	readonly to?: RouteId
	/** URL a la que enlaza la etiqueta, para un destino que no es una ruta de la aplicación; `to` gana. */
	readonly href?: string
}

/**
 * Reparte un total en filas: la etiqueta, una nota opcional, el valor escrito y una barra tan larga como ese valor
 * frente al mayor, o frente a `max`. Para el avance de una sola tarea usa `<UIProgress>`, y para series o categorías
 * con ejes, `<UIChart>`.
 *
 * No ordena las filas: pásalas en el orden en que quieras leerlas. Una lista sin filas no pinta nada, y los atributos
 * que no son props llegan al `<ul>`.
 *
 * **Accesibilidad.** Es un `<ul>` con el nombre `label`, y cada fila se lee como texto («Directo: 4.200»). La barra es
 * decorativa (`aria-hidden`): el valor no depende de ella ni del color. Con colores forzados las barras siguen
 * viéndose, y con movimiento reducido cambian de largo sin transición.
 *
 * El grosor de las barras sale de `--ui-progress-height`, la misma variable de `<UIProgress>`.
 *
 * @since 2.4.0
 * @example
 * ```html
 * <UIBarList label="Ventas por canal" bind:items="[{ key: 'web', label: 'Web', value: 4200 }, { key: 'tienda', label: 'Tienda', value: 1800, note: 'Madrid' }]" />
 * ```
 */
export type UIBarListProps = Omit<ElementAttributes<'ul'>, 'class' | 'aria-label'> &
	UIPartProps<
		'base' | 'item' | 'label' | 'link' | 'value' | 'note' | 'bar' | 'indicator',
		{
			/** Filas en orden de lectura; cada una necesita una `key` única. */
			items: readonly UIBarListItem[]
			/** Nombre accesible de la lista: «Ventas por canal». */
			label: string
			/**
			 * Cómo se escribe cada valor. Sin ella, `Intl.NumberFormat` con el idioma del documento.
			 *
			 * @example `<UIBarList label="Ingresos" bind:items="rows" bind:format="(value) => value + ' €'" />`
			 */
			format?: (value: number) => string
			/** Valor que corresponde a la barra llena. Sin él (o con uno que no es mayor que 0), el de la fila mayor; un valor por encima se queda en el final de la barra. */
			max?: number
			/** Color de las barras: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`; `"primary"` por defecto. */
			color?: UIBarListColor
			/** Altura de las barras, de `--ui-progress-height`: `sm` (la mitad), `md` o `lg` (una vez y media); `"md"` por defecto. */
			size?: UIBarListSize
			/** Tratamiento: `solid` (pista y barra de los pasos 4 y 9 del tono) o `soft` (3 y 8); `"solid"` por defecto. */
			variant?: UIBarListVariant
			/** Clases adicionales de la lista; equivale a `ui.base`. */
			class?: string
		}
	>
