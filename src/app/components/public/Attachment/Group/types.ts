import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'

/**
 * La lista de adjuntos `<UIAttachment>`. `layout` los pone en una columna (`list`), en una rejilla (`grid`) o en una
 * fila que se desplaza de lado (`scroll`). Cada adjunto lleva `as="li"`.
 *
 * **Accesibilidad.** Es un `<ul role="list">`: nómbralo con `aria-label` si hace falta. Al quitar el adjunto que tiene
 * el foco, éste pasa al siguiente, al anterior o a la lista. Los demás atributos llegan al `<ul>`.
 *
 * El ancho mínimo de una columna de la rejilla sale de `--ui-attachment-grid-min`, y el de cada adjunto en fila, de
 * `--ui-attachment-scroll-width`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIAttachmentGroup layout="scroll" aria-label="Archivos adjuntos">
 * 	<UIAttachment as="li" name="informe.pdf" bind:bytes="482304" removable />
 * 	<UIAttachment as="li" name="foto.jpg" bind:bytes="1204000" removable />
 * </UIAttachmentGroup>
 * ```
 */
export type UIAttachmentGroupProps = Omit<ElementAttributes<'ul'>, 'class'> &
	UIPartProps<
		'base' | 'scroller',
		{
			/** Disposición: `list`, una columna, `grid`, una rejilla, o `scroll`, una fila que desplaza; `"list"` por defecto. */
			readonly layout?: 'list' | 'grid' | 'scroll'
			/** Clases adicionales del `<ul>`. */
			readonly class?: string
		}
	>
