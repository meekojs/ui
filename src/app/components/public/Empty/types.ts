import type { UIPartProps } from '../../../types/theme'

/**
 * Lo que se pinta cuando no hay nada que mostrar: una búsqueda sin resultados o una lista vacía, con la forma de
 * continuar. Para una carga en curso, `UISkeleton`; para un problema, `UIAlert`.
 *
 * Con `layout="inline"` va dentro del contenido; con `panel` es una caja sobre una superficie neutra. El orden es
 * título, descripción, contenido del snippet `default` y acciones.
 *
 * **Accesibilidad.** El título y la descripción son párrafos, no encabezados, y no hay región viva: si aparece tras una
 * acción y hay que anunciarlo, ponlo dentro de una que ya existiera.
 *
 * @example `<UIEmpty title="Sin resultados" layout="panel" />`
 */
export type UIEmptyProps = UIPartProps<
	'base' | 'title' | 'description' | 'actions',
	{
		/** Título del estado vacío; sin él, el de los mensajes de UI («no hay resultados»). */
		title?: string
		/** Segunda línea: por qué está vacío o cómo continuar. */
		description?: string
		/**
		 * Disposición: dentro del contenido (`inline`, por defecto) o como panel (`panel`).
		 *
		 * @since 1.12.0 sustituye a `variant`, que queda para el tratamiento visual del catálogo.
		 */
		layout?: 'inline' | 'panel'
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): el estado vacío
		 * es un sólido de ese color, con el texto que más contraste le da, también con `layout="inline"`. Va en
		 * `--ui-surface-source`, con la clase `ui-surface`. `layout="panel"` es una superficie neutra.
		 *
		 * @since 1.15.0
		 * @example `<UIEmpty layout="panel" surface="#7c3aed" title="Nada por aquí" />`
		 */
		surface?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
