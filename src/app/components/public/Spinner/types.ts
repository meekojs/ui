import type { UIColor } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Tamaño de un spinner: `sm`, `md` o `lg`. */
export type UISpinnerSize = 'sm' | 'md' | 'lg'
/** Color de un spinner: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la superficie en la que está. */
export type UISpinnerColor = UIColor

/**
 * Indicador de una espera corta sin progreso conocido, el mismo anillo que pinta `UIButton` con `loading`. Para un
 * contenido con forma conocida, `UISkeleton`; si se sabe cuánto falta, `UIProgress`.
 *
 * Sin `color` toma el del texto que lo rodea. El tamaño sale de los tokens `--ui-spinner-size-*`. Con
 * `prefers-reduced-motion` no gira.
 *
 * **Accesibilidad.** Es un `role="status"` llamado `label`. Con `decorative` queda oculto, para cuando el contenedor o
 * el texto ya anuncian la carga.
 *
 * @since 1.15.0
 * @example `<UISpinner size="lg" color="primary" />`
 */
export type UISpinnerProps = UIPartProps<
	'base',
	{
		/** Lado, de `--ui-spinner-size-sm`, `-md` o `-lg`; `"md"` por defecto. */
		size?: UISpinnerSize
		/** Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto` (el acento de la superficie en la que está). Sin él hereda el color del texto. */
		color?: UISpinnerColor
		/** Nombre accesible; usa los mensajes de UI por defecto («Cargando»). */
		label?: string
		/** Lo oculta a los lectores de pantalla (`aria-hidden`), dentro de un contenedor que ya anuncia la carga. */
		decorative?: boolean
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
