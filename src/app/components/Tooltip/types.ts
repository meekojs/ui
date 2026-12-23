import type { PopoverPlacement, PopoverSlots, PopoverTrigger } from '../Popover/types'

/**
 * Snippets de `<UITooltip>`: `trigger` es el contenido del botón que pinta Meeko, `anchor` lo sustituye
 * por un elemento propio, que debe poder recibir el foco, y `default` es un contenido con formato, que
 * va detrás de `text` si están los dos.
 * @since 1.8.0
 * @example
 * ```html
 * <UITooltip text="Guardar los cambios">
 *   <snippet name="anchor" params="trigger"><UIButton bind="trigger">Guardar</UIButton></snippet>
 * </UITooltip>
 * ```
 */
export interface TooltipSnippets {
	/** Contenido con formato; con `text`, va detrás. */
	default?: []
	/** Contenido del `<button>` disparador que pinta Meeko. */
	trigger?: []
	/** Un disparador propio: recibe en {@link PopoverTrigger} su `id`, su `aria-describedby` y su `interestfor`. */
	anchor?: [trigger: PopoverTrigger]
}

/**
 * Un texto breve que describe a su disparador. Para contenido con controles o que haya que leer con calma,
 * `<UIPopover>`.
 *
 * Se abre con el puntero, tras `openDelay`, y con el foco; `Esc` lo cierra y no roba el foco. El botón disparador lo
 * pinta Meeko con el snippet `trigger`; para usar uno tuyo, `anchor`, extendiendo `bind="trigger"`. No pongas en él
 * nada imprescindible: en táctil no es fiable, y según el navegador aparece al tocar, sólo mientras se mantiene pulsado
 * o no aparece.
 *
 * **Accesibilidad.** Su contenido tiene el papel `tooltip` y se asocia al disparador con `aria-describedby`: describe,
 * no nombra. Un botón de sólo icono necesita además su propio nombre.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UITooltip text="Se publica al guardar" placement="right"><snippet name="trigger">?</snippet></UITooltip>
 * ```
 */
export interface UITooltipProps {
	/** El texto; o el snippet `default`, para un contenido con formato. */
	readonly text?: string
	/** Dónde se abre respecto al disparador; `"top"` por defecto. */
	readonly placement?: PopoverPlacement
	/** Separación en píxeles entre el disparador y el tooltip; `6` por defecto. */
	readonly offset?: number
	/**
	 * Milisegundos que el puntero espera sobre el disparador antes de abrir; `300` por defecto.
	 *
	 * @since 1.18.0 sustituye a `delay`, retirada en la 2.0.
	 * @example `<UITooltip text="Ayuda" bind:openDelay="150">…</UITooltip>`
	 */
	readonly openDelay?: number
	/** Milisegundos antes de cerrar al salir el puntero; `150` por defecto. */
	readonly closeDelay?: number
	/**
	 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`) en lugar de la
	 * superficie elevada del tooltip. Va en `--ui-surface-source`; véase `UIPopover`.
	 *
	 * @since 1.15.0
	 * @example `<UITooltip text="Nuevo" surface="#7c3aed">…</UITooltip>`
	 */
	readonly surface?: string
	/** Clases del tooltip; equivale a `ui.base`. */
	readonly class?: string
	/**
	 * Clases adicionales por slot: `base`, el tooltip, y `trigger`, el `<button>` disparador que pinta Meeko.
	 *
	 * @since 2.2.0
	 * @example `<UITooltip text="Ayuda" bind:ui="{ trigger: 'underline' }"><snippet name="trigger">?</snippet></UITooltip>`
	 */
	readonly ui?: PopoverSlots
	/**
	 * Nombre anterior de `ui.trigger`: clases del `<button>` disparador que pinta Meeko, que se suman a las de `ui.trigger`.
	 *
	 * @deprecated Usa `ui.trigger`; `triggerClass` desaparece en la 3.0.
	 */
	readonly triggerClass?: string
	/** `id` del disparador; por defecto, uno de `useId`. */
	readonly triggerId?: string
}
