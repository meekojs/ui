import type { ElementAttributes } from '@meekojs/meeko'

/**
 * Une varios botones, o un campo con sus botones, en una sola pieza: `<UIButton>`, `<UIIconButton>`, `<UICopyButton>`,
 * el disparador de un `<UIMenu>` o de un `<UIPopover>`, un `<UIInput>` o cualquier `<button>` o `<input>`. Para botones
 * que se quedan pulsados, `<UIToggleGroup>`; para un campo con complementos, `<UIInputGroup>`.
 *
 * Les quita el radio de los lados que se tocan y los solapa un píxel para que compartan borde, con el que tiene el foco o el puntero por encima de sus vecinos; cada hijo conserva su
 * `variant`, `color` y `size`. Un campo ocupa el ancho que dejan los botones, y el panel de un menú o de un tooltip,
 * hermano de su disparador, no cuenta como hijo. Los tratamientos sin borde (`solid`, `soft`, `ghost`) quedan fundidos:
 * `divided` dibuja una línea entre ellos. Un `<UISelect>` o un `<UICombobox>` no se pueden unir así, porque su raíz es
 * una caja que contiene el disparador.
 *
 * **Accesibilidad.** Es un `<div role="group">`. Dale un nombre con `label` o `labelledBy` cuando el grupo signifique
 * algo; uno sólo decorativo no lo necesita. No añade teclado: cada hijo sigue siendo una parada del tabulador.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIButtonGroup label="Paginación">
 *   <UIButton variant="outline" color="neutral">Anterior</UIButton>
 *   <UIButton variant="outline" color="neutral">Siguiente</UIButton>
 * </UIButtonGroup>
 * <UIButtonGroup>
 *   <UIInput name="q" aria-label="Buscar" />
 *   <UIButton variant="solid">Buscar</UIButton>
 * </UIButtonGroup>
 * ```
 */
export type UIButtonGroupProps = Omit<ElementAttributes<'div'>, 'aria-label' | 'aria-labelledby' | 'class' | 'role'> & {
	/** Nombre accesible del grupo: su `aria-label`. */
	readonly label?: string
	/** `id` de un título visible que nombra al grupo: su `aria-labelledby`. */
	readonly labelledBy?: string
	/** Dirección en la que se unen los hijos: `horizontal` (por defecto), en fila, o `vertical`, apilados. */
	readonly orientation?: 'horizontal' | 'vertical'
	/** Dibuja una línea entre los hijos que no tienen borde propio (`solid`, `soft`, `subtle`, `ghost`); `false` por defecto. */
	readonly divided?: boolean
	/** Clases adicionales del elemento raíz, ganan a las del componente. */
	readonly class?: string
}
