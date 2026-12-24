import type { UIPartProps } from '../../../types/theme'

/** Tamaño de una tecla: `sm` o `md`. */
export type UIKbdSize = 'sm' | 'md'

/**
 * Snippets de `<UIKbd>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIKbd><snippet name="default">Esc</snippet></UIKbd>
 * ```
 */
export interface KbdSnippets {
	/** La tecla, cuando no se pasa `keys`. */
	default?: []
}

/**
 * Una tecla o una combinación de teclas, para explicar un atajo en un texto, un botón o un tooltip.
 *
 * Con el snippet por defecto pinta una tecla; con `keys`, una combinación, y `keys` gana. No escucha el teclado: el
 * atajo lo programa la aplicación.
 *
 * **Accesibilidad.** Es un `<kbd>`; una combinación es un `<kbd>` con uno por tecla, y el separador no se lee.
 *
 * @since 1.15.0
 * @example `<UIKbd bind:keys="['Ctrl', 'K']" />`
 */
export type UIKbdProps = UIPartProps<
	'base' | 'key' | 'separator',
	{
		/** Las teclas de una combinación, por ejemplo `['⌘', 'K']`. Sustituyen al snippet por defecto. */
		keys?: readonly string[]
		/** Tamaño del texto: `sm` o `md`; `"md"` por defecto. */
		size?: UIKbdSize
		/** Texto entre las teclas de una combinación; `"+"` por defecto. */
		separator?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
