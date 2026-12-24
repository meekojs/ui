import type { UIPartProps } from '../../../types/theme'

/**
 * El hueco de un contenido que está cargando, con su forma aproximada: líneas de texto, un círculo para un avatar o un
 * rectángulo para una imagen. Para una espera sin forma conocida, `UISpinner` o `UIProgress`.
 *
 * Con `shape="line"` cada línea mide lo mismo que una de texto, así la página no salta al llegar el dato. El tamaño del
 * círculo y del rectángulo sale de `--ui-skeleton-circle-size` y `--ui-skeleton-rect-height`.
 *
 * **Accesibilidad.** Cada uno es un `role="status"` llamado `label`. En una lista de muchos, márcalos `decorative` y
 * anuncia la carga una sola vez desde el contenedor.
 *
 * @example `<UISkeleton bind:lines="3" bind:widths="['full', 'long', 'short']" />`
 */
export type UISkeletonProps = UIPartProps<
	'base' | 'row' | 'line',
	{
		/**
		 * Forma: `text` (por defecto) dibuja `lines` líneas; `line` dibuja `lines` líneas (una por defecto) que miden lo que una
		 * línea de texto (`1lh`, la del texto que lo rodea) y se tocan entre sí, para que la pantalla no se mueva al llegar el
		 * dato; `circle` y `rect` dibujan un único bloque (de los tokens `--ui-skeleton-circle-size` y `--ui-skeleton-rect-height`;
		 * cámbialo con `ui.line`) e ignoran `lines` y `widths`.
		 *
		 * @since 1.16.0
		 */
		shape?: 'text' | 'line' | 'circle' | 'rect'
		/**
		 * Lo oculta a los lectores de pantalla (`aria-hidden`, sin `role` ni nombre), dentro de un contenedor que ya anuncia la carga.
		 *
		 * @since 1.16.0
		 */
		decorative?: boolean
		/**
		 * Número de líneas con `shape="text"` o `shape="line"`. Con `line`, una; con `text`, tres, salvo que `class` o
		 * `ui.base` lleven una clase `h-*` o `size-*`: entonces es una sola barra que llena esa altura.
		 */
		lines?: number
		/** Ancho de cada línea, por su posición: `full`, `long` o `short`; sin él, `full`. */
		widths?: readonly ('full' | 'long' | 'short')[]
		/** Nombre accesible; usa los mensajes de UI por defecto. */
		label?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
