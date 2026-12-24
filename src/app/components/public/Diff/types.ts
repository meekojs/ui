import type { UIPartProps } from '../../../types/theme'

/**
 * Tipo de línea de un `<UIDiff>`.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const kind: UIDiffLineKind = 'hunk'
 * ```
 */
export type UIDiffLineKind = 'add' | 'context' | 'file' | 'hunk' | 'remove'

/**
 * Muestra un diff unificado, con las líneas añadidas y quitadas marcadas por color: cambios de una guía, de un archivo
 * o de un texto. Para código sin comparar, `UICodeBlock`.
 *
 * Recibe el diff ya hecho, no compara dos textos. Sin `diff` pinta un párrafo con `emptyText`. Las líneas largas se
 * desplazan en horizontal salvo con `wrap`. Funciona sin JavaScript.
 *
 * **Accesibilidad.** Es un `<pre>` con `label` como `aria-label` que recibe el foco, para desplazarlo con el teclado.
 * Las líneas añadidas y quitadas llevan delante un texto para lectores de pantalla, así que no dependen del color.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIDiff bind:diff="patch" label="Cambios en la guía" />
 * ```
 */
export type UIDiffProps = UIPartProps<
	'base' | 'line' | 'empty',
	{
		/** El diff unificado, tal cual. */
		readonly diff: string
		/** Nombre accesible del bloque. */
		readonly label: string
		/** Lo que se escribe en lugar del bloque cuando no hay cambios; por defecto, el de los mensajes de UI. */
		readonly emptyText?: string
		/**
		 * Texto para lectores de pantalla delante de las líneas de cada tipo; las añadidas y las quitadas ya traen el de
		 * los mensajes de UI.
		 */
		readonly lineLabels?: Readonly<Partial<Record<UIDiffLineKind, string>>>
		/**
		 * Parte las líneas largas en lugar de desplazarlas en horizontal, y el color de cada línea cubre todo el ancho del
		 * bloque. Útil al comparar prosa o Markdown, donde cada párrafo es una línea. Como `wrap` de `UICodeBlock`; `false`
		 * por defecto.
		 *
		 * @since 2.3.0
		 */
		readonly wrap?: boolean
		/** Clases adicionales del elemento raíz, el `<pre>` o el mensaje sin cambios; equivale a `ui.base`. */
		readonly class?: string
	}
>
