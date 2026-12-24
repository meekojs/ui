import type { UIPartProps } from '../../../types/theme'
import type { PopoverPlacement } from '../Popover/types'

/**
 * Snippets de `<UIHint>`: `default` es una ayuda con formato, en lugar de `text`.
 * @since 1.10.0
 * @example
 * ```html
 * <UIHint>Se calcula con los pedidos <strong>pagados</strong>.</UIHint>
 * ```
 */
export interface HintSnippets {
	/** Contenido con formato del tooltip. Úsalo sin `text`: con los dos se pintan ambos. */
	default?: []
}

/**
 * `<UIHint>` es un icono ⓘ con una ayuda breve, para ponerlo junto a un texto o dentro de un encabezado: es contenido
 * de frase y toma el tamaño y el color del texto que lo rodea. Para describir un control tuyo usa `<UITooltip>`; si la
 * ayuda lleva enlaces o controles, o hay que leerla con calma, `<UIPopover>`.
 *
 * La ayuda se abre con el puntero, con el foco y al pulsar el icono, también en táctil, donde no hay puntero que
 * señale. No pongas en ella nada imprescindible ni interactivo. Da `text` o el snippet `default`, no los dos: se
 * pintarían ambos.
 *
 * El área que responde al toque sobresale del icono lo que diga `--ui-hint-hit-area`.
 *
 * **Accesibilidad.** Es un `<button>` alcanzable con `Tab`, con `label` como nombre («Más información» por defecto, de
 * los mensajes) y descrito por la ayuda (`aria-describedby`). Al recibir el foco la ayuda se abre sin llevárselo, y
 * `Esc` la cierra.
 *
 * @since 1.10.0
 * @example
 * ```html
 * <h2>Ingresos <UIHint text="Importe cobrado, sin impuestos ni devoluciones." /></h2>
 * <p>Margen <UIHint label="Qué es el margen" placement="right">Ingresos menos <em>costes directos</em>.</UIHint></p>
 * ```
 */
export type UIHintProps = UIPartProps<
	'base' | 'icon' | 'tooltip',
	{
		/** El texto de la ayuda; o el snippet `default`, para un contenido con formato. */
		readonly text?: string
		/** Nombre accesible del botón; por defecto, el texto `hint.label` de los mensajes de UI. */
		readonly label?: string
		/** Dónde se abre la ayuda respecto al icono; `"top"` por defecto. */
		readonly placement?: PopoverPlacement
		/** `id` del botón; por defecto, uno de `useId`. */
		readonly id?: string
		/** Clases adicionales del botón; equivale a `ui.base`. */
		readonly class?: string
	}
>
