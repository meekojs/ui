import type { UIColor, UIRadius } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Tratamiento visual de un badge. */
export type UIBadgeVariant = 'soft' | 'solid' | 'surface' | 'outline'
/** Color de un badge; `auto` es el acento de la superficie en la que está. */
export type UIBadgeColor = UIColor
/** Radio del contorno de un badge. */
export type UIBadgeRadius = UIRadius

/**
 * Etiqueta corta de estado o categoría junto a un título, una fila o un elemento: «Publicado», «Beta», un contador. No
 * es interactiva; para un estado que es sólo un punto de color, `UIStatusDot`, y para un mensaje con título o acciones,
 * `UIAlert`.
 *
 * Sin `variant`, `color` ni `radius` se usan los de `ui.defaults` y, si no los hay, una píldora `soft` y `neutral`.
 *
 * **Accesibilidad.** Es un `<span>` con su texto, sin papel ni región viva: un cambio no se anuncia. El punto de `dot`
 * es decorativo, así que el significado tiene que estar en el texto y no sólo en el color.
 *
 * @since 1.12.0 `variant`, `color` y `radius` sustituyen a `tone` (`accent` es `color="primary"`) y a `appearance`.
 * @example `<UIBadge color="success" dot>Publicado</UIBadge>`
 */
export type UIBadgeProps = UIPartProps<
	'base' | 'dot',
	{
		/** Tratamiento visual: `soft`, `solid`, `surface` u `outline`; `"soft"` por defecto. */
		variant?: UIBadgeVariant
		/** Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto` (el acento de la superficie en la que está); `"neutral"` por defecto. */
		color?: UIBadgeColor
		/** Radio del contorno, de `none` a `full`; `"full"` por defecto. */
		radius?: UIBadgeRadius
		/** Indicador circular decorativo. */
		dot?: boolean
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
