import type { UIPartProps } from '../../../types/theme'

/** Orientación de un separador: `horizontal` o `vertical`. */
export type UISeparatorOrientation = 'horizontal' | 'vertical'

/**
 * Snippets de `<UISeparator>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UISeparator><snippet name="default">o continúa con</snippet></UISeparator>
 * ```
 */
export interface SeparatorSnippets {
	/** El texto centrado entre las dos líneas, en lugar de `label`. */
	default?: []
}

/**
 * Una línea que separa contenido, horizontal o vertical, con un texto opcional en el centro, como «o continúa con».
 *
 * Con `label` o el snippet por defecto el texto va entre dos líneas. La vertical ocupa el alto de su contenedor
 * flexible. La línea toma el color de borde de la superficie en la que está.
 *
 * **Accesibilidad.** Es decorativo (`role="none"`). Con `bind:decorative="false"` es un `role="separator"` con
 * `aria-orientation`, y su nombre es `label`: el texto del snippet no lo nombra.
 *
 * @since 1.15.0
 * @example `<UISeparator label="o continúa con" />`
 */
export type UISeparatorProps = UIPartProps<
	'base' | 'label',
	{
		/** Dirección de la línea: `horizontal` (ocupa el ancho) o `vertical` (ocupa el alto del contenedor flexible); `"horizontal"` por defecto. */
		orientation?: UISeparatorOrientation
		/** Si es `true` (por defecto) no se expone a los lectores de pantalla; con `false` es un `role="separator"`. */
		decorative?: boolean
		/** Texto centrado entre las dos líneas. El snippet por defecto lo sustituye. */
		label?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
