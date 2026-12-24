import type { ChartOrientation, ChartType } from '../../../lib/data/chart'
import type { UIPartProps } from '../../../types/theme'

export type { ChartOrientation, ChartType }

/** Alto del área de un gráfico: `sm`, `md` o `lg`, de los tokens `--ui-chart-height-*`. */
export type UIChartSize = 'sm' | 'md' | 'lg'

/**
 * Color de una serie: un color de UI de la paleta de gráficos (`--ui-chart-<color>`), el paso 9 de su escala a una
 * luminosidad que llega a 3:1 sobre la página en los dos temas. Sin él, cada serie toma el siguiente de la paleta
 * categórica `--ui-chart-1…8`.
 */
export type UIChartColor = 'primary' | 'secondary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'cyan' | 'orange'

/** Las claves de `T` cuyo valor es un número: las que puede dibujar una serie. */
export type ChartNumericKey<T> = { [K in keyof T]-?: T[K] extends number | null | undefined ? K : never }[keyof T]

/**
 * Una serie del gráfico: la clave numérica de cada fila que dibuja, su nombre en la leyenda, el tooltip y la
 * tabla, y su color opcional.
 */
export interface UIChartSeries<T> {
	/** Propiedad numérica de cada fila de `data`; un valor que falta o no es un número finito deja un hueco. */
	readonly key: ChartNumericKey<T>
	/** Nombre visible de la serie. */
	readonly label: string
	/** Color de la serie; por defecto, el siguiente de la paleta categórica. */
	readonly color?: UIChartColor
}

/**
 * Gráfico de barras (verticales u horizontales, agrupadas o apiladas), líneas, áreas o circular (de anillo con
 * `donut`), dibujado en SVG en el servidor: se ve completo sin JavaScript. Para una tendencia junto a una cifra usa
 * `<UIStat>` o `<UISparkline>`, y para repartir un total en pocas filas, `<UIBarList>`.
 *
 * Ocupa el ancho de su contenedor y la altura de `size`; un gráfico circular es tan ancho como su círculo y su leyenda.
 * En contenedores estrechos se muestran menos etiquetas de categoría. Los números y las fechas se escriben con `Intl`
 * en el idioma del documento. Con un toque, el punto elegido sigue visible al levantar el dedo, hasta tocar fuera del
 * área, pulsar Escape o tocar otro punto.
 *
 * **Accesibilidad.** El área es una imagen (`role="img"`) con un resumen como nombre, y los datos están además en una
 * tabla dentro de un `<UIDisclosure>`. Al hidratar se llega con Tab: las flechas, Inicio y Fin recorren las categorías,
 * cada valor se anuncia y Escape cierra el tooltip. Las series de líneas se distinguen también por el trazo y los
 * marcadores, la leyenda conserva sus colores con colores forzados y con movimiento reducido no hay animaciones.
 *
 * Se ajusta con `--ui-chart-height-sm`, `-md` y `-lg`, la paleta `--ui-chart-1` a `--ui-chart-8` y los colores
 * `--ui-chart-<color>`, además de `--ui-chart-bar-radius`, `--ui-chart-stroke-width`, `--ui-chart-area-opacity`,
 * `--ui-chart-dim-opacity`, `--ui-chart-category-width` y `--ui-chart-duration`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIChart
 * 	type="bar"
 * 	x="month"
 * 	bind:data="sales"
 * 	bind:series="[{ key: 'revenue', label: 'Ingresos' }, { key: 'costs', label: 'Gastos' }]"
 * 	bind:valueFormat="{ style: 'currency', currency: 'EUR', notation: 'compact' }"
 * />
 * ```
 */
export type UIChartProps<T extends object> = UIPartProps<
	'base' | 'frame' | 'yAxis' | 'xAxis' | 'tick' | 'plot' | 'svg' | 'grid' | 'baseline' | 'band' | 'bar' | 'area' | 'line' | 'marker' | 'cursor' | 'slice' | 'tooltip' | 'tooltipTitle' | 'tooltipRow' | 'swatch' | 'legend' | 'legendItem' | 'empty' | 'loading' | 'table',
	{
		/** Filas de datos, una por categoría, en el orden en que se dibujan. */
		data: readonly T[]
		/** Propiedad de cada fila con su categoría: un texto, un número o una `Date` (que se escribe con `xFormat`, en UTC). */
		x: keyof T
		/** Series que se dibujan, cada una con su clave numérica, su nombre y su color opcional. Un gráfico circular usa la primera. */
		series: readonly UIChartSeries<T>[]
		/** Tipo de gráfico: `bar` (por defecto), `line`, `area` o `pie`. */
		type?: ChartType
		/** Apila las series de barras o áreas: las positivas hacia arriba y las negativas hacia abajo. */
		stacked?: boolean
		/** Barras verticales (`vertical`, por defecto) u horizontales, con las categorías en el eje izquierdo. */
		orientation?: ChartOrientation
		/** Con `type="pie"`, un anillo en lugar de un círculo lleno. */
		donut?: boolean
		/** Altura del área del gráfico, de los tokens `--ui-chart-height-*`: `sm`, `md` (por defecto) o `lg`. */
		size?: UIChartSize
		/** Mínimo del eje de valores; por defecto, el menor valor redondeado (y 0 en barras y áreas). */
		min?: number
		/** Máximo del eje de valores; por defecto, el mayor valor redondeado. */
		max?: number
		/** Número aproximado de intervalos del eje de valores; 5 por defecto. */
		ticks?: number
		/** Formato de los valores, opciones de `Intl.NumberFormat`, como `{ style: 'currency', currency: 'EUR' }`. */
		valueFormat?: Intl.NumberFormatOptions
		/**
		 * Idioma (etiqueta BCP 47, como `es-BO`) con el que se escriben los números, los porcentajes y las fechas del gráfico
		 * (`valueFormat` y `xFormat`); por defecto, el idioma de la app. Importa cuando el símbolo de una moneda depende de
		 * la región: con `es`, `BOB` sale como `250 BOB` y con `es-BO`, como `Bs 250`. No cambia los textos del gráfico.
		 *
		 * @since 2.0.0
		 */
		locale?: string
		/** Formato de las categorías: opciones de `Intl.DateTimeFormat` si son fechas (`{ month: 'short' }`) o de `Intl.NumberFormat` si son números. */
		xFormat?: Intl.DateTimeFormatOptions | Intl.NumberFormatOptions
		/** Muestra la leyenda; por defecto, con dos series o más y en los gráficos circulares. */
		legend?: boolean
		/** Dibuja la rejilla de los valores; `true` por defecto. */
		grid?: boolean
		/** Marca cada punto de líneas y áreas; por defecto, sólo en líneas, con varias series o hasta 16 puntos. */
		markers?: boolean
		/** Ofrece la tabla de los datos en un `<UIDisclosure>` bajo el gráfico; `true` por defecto. */
		table?: boolean
		/** Cabecera de la columna de las categorías en la tabla; por defecto, el mensaje `chart.category`. */
		xLabel?: string
		/**
		 * Texto visible cuando no hay valores que dibujar, en lugar de los ejes; por defecto, el mensaje `chart.noData`. El
		 * snippet `empty` lo sustituye por contenido propio.
		 *
		 * @since 1.16.0
		 */
		emptyText?: string
		/**
		 * Carga los datos: dibuja un esqueleto de la altura del área, sin ejes, leyenda ni tabla, y marca el gráfico con
		 * `aria-busy`. Cargar no es estar vacío: con `loading` no se muestra el texto de «sin datos». Respeta `prefers-reduced-motion`.
		 *
		 * @since 1.16.0
		 */
		loading?: boolean
		/** Nombre accesible; por defecto, un resumen con el tipo, las series, las categorías y el rango de valores. */
		label?: string
		/** Clases adicionales del `<figure>`; equivale a `ui.base`. */
		class?: string
	}
>
