import type { UIColor } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Color de un sparkline: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la superficie en la que está. */
export type UISparklineColor = UIColor

/**
 * Una serie de números dibujada como una línea pequeña, para ver la tendencia junto a una cifra o en una fila de tabla.
 * Para leer valores con ejes y leyenda, `UIChart`.
 *
 * Ocupa el ancho de su contenedor y la altura de `--ui-sparkline-height`, sin depender de JavaScript y sin deformar el
 * trazo. La línea se dibuja una vez al aparecer, salvo con `prefers-reduced-motion`. Los valores que no son números
 * finitos se omiten.
 *
 * **Accesibilidad.** Es una imagen (`role="img"`) cuyo nombre es `label` o un resumen con el mínimo, el máximo y el
 * último valor en el idioma del documento. Con `interactive` recibe el foco tras hidratar: las flechas, `Inicio` y
 * `Fin` recorren los puntos, que se anuncian, y `Esc` quita la marca.
 *
 * @since 1.10.0
 * @since 1.12.0 `color` sustituye a `tone` (`accent` es `color="primary"`).
 * @example `<UISparkline bind:values="[3, 5, 4, 8, 7]" area color="success" />`
 */
export type UISparklineProps = UIPartProps<
	'base' | 'area' | 'line' | 'frame' | 'svg' | 'dot' | 'tooltip',
	{
		/** Valores en orden, del más antiguo al más reciente; los que no son números finitos se omiten. */
		values: readonly number[]
		/** Rellena el área bajo la línea, en el mismo color con poca opacidad. */
		area?: boolean
		/** Color de la línea, el paso 11 de su escala (`neutral`, el texto suave; `auto`, el acento de la superficie en la que está); sin él, `currentColor`. */
		color?: UISparklineColor
		/** Mínimo del eje vertical, como `0`; por defecto, el menor valor. */
		min?: number
		/** Máximo del eje vertical; por defecto, el mayor valor. */
		max?: number
		/** Nombre accesible; por defecto, el resumen del mensaje `sparkline.label`. */
		label?: string
		/** Formato de los números del resumen, como `{ style: 'currency', currency: 'EUR' }`. */
		format?: Intl.NumberFormatOptions
		/**
		 * Marca con un punto el valor más cercano al puntero y lo muestra en un tooltip, con el formato de `format`; con el
		 * teclado (el sparkline recibe el foco al tabular, tras hidratar), las flechas, Inicio y Fin mueven el punto, un lector
		 * de pantalla oye su valor y Escape lo quita. Con `interactive` la raíz es un `<span>` que contiene el `<svg>`; sin ella, el `<svg>`
		 * de siempre. Los valores que no son números finitos se omiten: sin ninguno, o con un solo valor, también funciona.
		 *
		 * @default false
		 * @since 2.4.0
		 */
		interactive?: boolean
		/**
		 * Un texto por punto, el día o la hora de cada valor, que el tooltip y el lector de pantalla leen antes del valor. Van en
		 * el orden de `values`: la etiqueta de un valor omitido no se usa.
		 *
		 * @since 2.4.0
		 */
		pointLabels?: readonly string[]
		/** Clases adicionales del `<svg>` (con `interactive`, del `<span>` que lo contiene); equivale a `ui.base`. */
		class?: string
	}
>
