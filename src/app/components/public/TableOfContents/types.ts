import type { UIPartProps } from '../../../types/theme'

/**
 * Una entrada de `<UITableOfContents>`: el `id` de un encabezado de la página.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const entry: UITableOfContentsEntry = { id: 'instalacion', text: 'Instalación', level: 2 }
 * ```
 */
export interface UITableOfContentsEntry {
	/** `id` del encabezado. */
	readonly id: string
	/** Texto del enlace. */
	readonly text: string
	/** Nivel del encabezado, de 2 a 4: los niveles 3 y 4 se sangran. */
	readonly level: number
}

/**
 * Vista de `<UITableOfContents>`: `aside` para la columna lateral de `<UILayoutDocs>` y `collapsible`, un
 * `<details>` para la columna de contenido, que `<UILayoutDocs>` sólo muestra cuando el lateral se oculta.
 *
 * @since 1.8.0
 * @since 1.12.0 se llama `UITableOfContentsLayout`; antes, `UITableOfContentsVariant`.
 * @example
 * ```ts
 * const layout: UITableOfContentsLayout = 'collapsible'
 * ```
 */
export type UITableOfContentsLayout = 'aside' | 'collapsible'

/**
 * El índice de la página, con enlaces a sus encabezados y la entrada que se está leyendo marcada. En una columna
 * lateral, como la de `<UILayoutDocs>`, usa `aside`; en la columna de contenido, `layout="collapsible"`, un `<details>`
 * que se cierra al elegir.
 *
 * Los enlaces funcionan sin JavaScript; el seguimiento de la entrada activa llega al hidratar, y `active` lo sustituye.
 * Sin entradas no pinta nada. Los niveles 3 y 4 se sangran.
 *
 * **Accesibilidad.** Es un `<nav>` llamado `label` y la entrada activa lleva `aria-current="location"`.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UITableOfContents bind:entries="toc" />
 * <UITableOfContents bind:entries="toc" layout="collapsible" />
 * ```
 */
export type UITableOfContentsProps = UIPartProps<
	'base' | 'title' | 'list' | 'collapsible' | 'summary' | 'chevron' | 'panel' | 'link',
	{
		/** Las entradas, en el orden de la página: el `id` de cada encabezado, su `text` y su `level`. */
		readonly entries: readonly UITableOfContentsEntry[]
		/** `id` de la entrada activa, si la controla la aplicación; desactiva el seguimiento del scroll. */
		readonly active?: string
		/**
		 * Vista; `"aside"` por defecto.
		 *
		 * @since 1.12.0 sustituye a `variant`, que queda para el tratamiento visual del catálogo.
		 */
		readonly layout?: UITableOfContentsLayout
		/** Título visible del índice y nombre de su `<nav>`; por defecto, el de los mensajes de UI. */
		readonly label?: string
		/** Clases adicionales del elemento raíz: el `<nav>` (`ui.base`) o, en la vista `collapsible`, el `<details>` (`ui.collapsible`). */
		readonly class?: string
	}
>
