import type { UIDensity } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'

/**
 * Tabla semántica para datos en filas y columnas, con formato por columna, pie y filas que se pulsan. No ordena, filtra
 * ni pagina: para eso, `UIDataTable`; para pares de etiqueta y valor, `UIDescriptionList`.
 *
 * Cada columna muestra la propiedad `key` de la fila, con `format` si lo tiene. Para el contenido propio, `cell-<key>`
 * gana a `cell`, y `header-<key>` a `header`. Si no cabe, se desplaza en horizontal dentro de su caja. Con
 * `on:rowClick` cada fila se pulsa: un botón en la celda del encabezado de fila (`rowHeader`, o la primera) se estira
 * sobre toda la fila, y los enlaces y botones de las demás celdas quedan por encima. Sin `on:rowClick` el HTML no
 * cambia.
 *
 * **Accesibilidad.** Es una `<table>` con cabeceras de columna y de fila. La caja que la desplaza recibe el foco y, con
 * `caption` o `label`, es una región con ese nombre. El botón de fila se llama como `rowLabel` o como el texto de su
 * celda.
 *
 * @since 2.2.0 `on:rowClick` y `rowLabel`.
 *
 * @example const props: UITableProps<{ id: number }> = { rows: [], columns: [{ key: 'id', label: 'ID', numeric: true }], rowKey: 'id' }
 */
export type UITableProps<T extends object> = UIPartProps<
	'base' | 'table' | 'caption' | 'section' | 'row' | 'bodyRow' | 'rowButton' | 'headerCell' | 'cell' | 'footerCell' | 'empty',
	{
		/** Filas de datos. */
		rows: readonly T[]
		/** Las columnas, en orden: cada una con la `key` de una propiedad de la fila y su `label`. */
		columns: readonly TableColumn<T>[]
		/**
		 * Identidad estable de cada fila: el nombre de una propiedad de texto o número, o una función que la devuelve.
		 */
		rowKey: TableRowKey<T>
		/** Densidad de celdas; `"normal"` por defecto. */
		density?: UIDensity
		/** Layout nativo o subgrid progresivo; `"native"` por defecto. */
		layout?: 'grid' | 'native'
		/** Plantilla de columnas para el layout grid. */
		gridColumns?: string
		/** Nombre visible y accesible de la tabla. */
		caption?: string
		/**
		 * Nombre accesible de la región que desplaza la tabla cuando no hay `caption`: la región lleva `role="region"` y
		 * este `aria-label`. Con `caption` (o el snippet `caption`), éste nombra la región y `label` no se usa.
		 *
		 * @since 1.16.0
		 * @example `<UITable label="Pedidos" … />`
		 */
		label?: string
		/** Oculta el título a la vista, cuando un encabezado ya lo dice; sigue nombrando la tabla y su región. `false` por defecto. */
		hideCaption?: boolean
		/** Oculta la fila de cabeceras. */
		hideHeader?: boolean
		/** Texto sin filas. */
		emptyText?: string
		/**
		 * Dice si una fila está seleccionada: la fila lleva `aria-selected` (`true` o `false`) y, seleccionada, el
		 * fondo del acento. Sin ella, ninguna fila lo lleva.
		 *
		 * @since 1.15.0
		 * @example `<UITable bind:rowSelected="(row) => chosen.value.includes(row.id)" … />`
		 */
		rowSelected?: (row: T) => boolean
		/**
		 * El orden de una columna, para el `aria-sort` de su `<th>`: `ascending`, `descending`, `none` si se puede
		 * ordenar y aún no lo está, o `undefined` si no se ordena. La tabla no ordena nada: lo hace quien la usa.
		 *
		 * @since 1.15.0
		 * @example `<UITable bind:columnSort="(column) => column.key === sort.key ? 'ascending' : 'none'" … />`
		 */
		columnSort?: (column: TableColumn<T>) => 'ascending' | 'descending' | 'none' | undefined
		/**
		 * Nombre accesible del botón de una fila que se pulsa (`on:rowClick`); por defecto, el texto de la celda que lo
		 * contiene. Sin `on:rowClick` no se usa.
		 *
		 * @since 2.2.0
		 * @example `<UITable bind:rowLabel="(row) => `Ver ${row.id}`" on:rowClick="(row) => open(row)" … />`
		 */
		rowLabel?: (row: T) => string
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): la tabla es un
		 * sólido de ese color, con el texto que más contraste le da. Sustituye a la superficie neutra. Va en
		 * `--ui-surface-source`, con la clase `ui-surface`.
		 *
		 * @since 1.15.0
		 * @example `<UITable surface="#7c3aed" … />`
		 */
		surface?: string
		/** Clases adicionales de la `<table>`; las del contenedor que la desplaza van en `ui.base`. */
		class?: string
	}
>

/** Valor de presentación de una celda; null y undefined se muestran vacíos. */
export type TableCellValue = string | number | boolean | null | undefined

/** Columna vinculada a una propiedad real de la fila, con formateador del tipo de esa propiedad. */
export type TableColumn<T extends object> = {
	[K in Extract<keyof T, string>]-?: {
		key: K
		label: string
		/** Alinea datos numéricos al extremo final. */
		numeric?: boolean
		/** Usa esta columna como encabezado de fila. */
		rowHeader?: boolean
		/**
		 * No parte el texto de sus celdas: un código, un identificador o una fecha. Por defecto, `true` en una columna
		 * `numeric`, porque una cantidad nunca se corta. Si la tabla no cabe, se desplaza en su contenedor.
		 * @since 1.10.0
		 */
		nowrap?: boolean
		/**
		 * Ancho mínimo de la columna, una longitud CSS (`'12rem'`, `'20ch'`): una columna de texto largo se parte y la
		 * tabla se desplaza en lugar de estrechar las columnas cortas. Sin él, la columna mide lo que pide su contenido
		 * y, en el layout `grid`, al menos `--ui-table-column-min`.
		 * @since 1.10.0
		 * @example `{ key: 'notes', label: 'Notas', minWidth: '20rem' }`
		 */
		minWidth?: string
		format?: (value: T[K], row: T) => TableCellValue
		footer?: TableCellValue | ((rows: readonly T[]) => TableCellValue)
	}
}[Extract<keyof T, string>]

/** Identidad estable de cada fila: una propiedad string/number o una función. */
export type TableRowKey<T extends object> =
	| {
			[K in Extract<keyof T, string>]-?: T[K] extends string | number ? K : never
	  }[Extract<keyof T, string>]
	| ((row: T) => string | number)
