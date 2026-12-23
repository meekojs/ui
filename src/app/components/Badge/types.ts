import type { UIPartProps } from '../../types/theme'
import type { UIColor, UIRadius } from '../../utils/look'

/** Tratamiento visual de un badge. */
export type UIBadgeVariant = 'soft' | 'solid' | 'surface' | 'outline'
/** Color de un badge; `auto` es el acento de la superficie en la que está. */
export type UIBadgeColor = UIColor
/** Radio del contorno de un badge. */
export type UIBadgeRadius = UIRadius

/**
 * Props de una etiqueta de estado, tratamiento (`variant`),
 * color semántico (`color`) y radio. Sin ellas, se usan los valores de `ui.defaults` y, después, una píldora
 * `soft` y `neutral` de radio `full`. `ui` añade clases a sus slots: `base` y `dot`.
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
