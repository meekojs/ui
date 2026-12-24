import type { ElementAttributes } from '@meekojs/meeko'

import type { UIColor } from '../../../lib/theme/look'

/** Tratamiento del código en línea: `soft`, `outline` o `plain`. */
export type UICodeVariant = 'soft' | 'outline' | 'plain'
/**
 * Color del código en línea: `code` (los colores del código de UI), `primary`, `secondary`, `neutral`, `success`,
 * `info`, `warning`, `danger` o `auto`, el acento de la superficie en la que está.
 */
export type UICodeColor = 'code' | UIColor
/** Tamaño del código en línea: `inherit` (relativo al texto que lo rodea), `xs`, `sm` o `md`. */
export type UICodeSize = 'inherit' | 'xs' | 'sm' | 'md'

/**
 * Snippets de `<UICode>`.
 *
 * @since 1.16.0
 * @example
 * ```meeko
 * <UICode><snippet name="default">meeko.config.ts</snippet></UICode>
 * ```
 */
export interface CodeSnippets {
	/** El código del fragmento. */
	default?: []
}

/**
 * Fragmento de código dentro de un texto: un nombre de archivo, un identificador o un valor. Para un bloque de código,
 * `UICodeBlock`.
 *
 * Por defecto tiene los colores del código en línea de `UIProse`; con `color` toma un tono del catálogo y `variant`
 * elige fondo (`soft`), borde (`outline`) o sólo la familia monoespaciada (`plain`). Su tamaño es relativo al del texto
 * que lo rodea, así que sigue a un título o a un párrafo. Los demás atributos, como `id`, `title` o `lang`, llegan al
 * elemento.
 *
 * **Accesibilidad.** Es un `<code>` sin más: no es un control ni tiene nombre propio.
 *
 * @since 1.16.0
 * @example
 * ```meeko
 * <p>Edita <UICode>meeko.config.ts</UICode> y reinicia el servidor.</p>
 * <UICode variant="outline" color="primary">GET /api/orders</UICode>
 * ```
 */
export type UICodeProps = Omit<ElementAttributes<'code'>, 'class' | 'color'> & {
	/** Tratamiento: `soft` (fondo), `outline` (borde) o `plain` (sólo la familia monoespaciada); `"soft"` por defecto. */
	variant?: UICodeVariant
	/**
	 * Color: `code` (los colores del código de UI, por defecto) o un tono del catálogo (`primary`, `secondary`,
	 * `neutral`, `success`, `info`, `warning`, `danger` o `auto`). En `neutral` el texto es el del contexto.
	 */
	color?: UICodeColor
	/** Tamaño: `inherit` (`--ui-prose-code-size` del texto que lo rodea, por defecto), `xs`, `sm` o `md`. */
	size?: UICodeSize
	/** Clases adicionales del elemento: ganan a las del componente. */
	class?: string
}
