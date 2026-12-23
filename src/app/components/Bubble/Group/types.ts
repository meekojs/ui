import type { ElementAttributes } from '@meekojs/meeko'

import type { UIBubbleAlign } from '../types'

/**
 * Varias burbujas seguidas del mismo autor: las apila con un hueco pequeño, las alinea a un lado y encadena las
 * esquinas de ese lado, para que se lean como una sola intervención. Da a cada `<UIBubble>` el mismo `align` que al
 * grupo.
 *
 * **Accesibilidad.** Es un `<div role="group">`: nómbralo con `aria-label` si hace falta saber de quién son. Los demás
 * atributos llegan al `<div>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIBubbleGroup align="end" aria-label="Mensajes de Luis">
 * 	<UIBubble align="end" variant="primary">Ya salgo.</UIBubble>
 * 	<UIBubble align="end" variant="primary">Llego en diez minutos.</UIBubble>
 * </UIBubbleGroup>
 * ```
 */
export type UIBubbleGroupProps = Omit<ElementAttributes<'div'>, 'class' | 'role'> & {
	/** Lado del autor: `start` o `end`; `"start"` por defecto. */
	readonly align?: UIBubbleAlign
	/** Clases adicionales del `<div>`. */
	readonly class?: string
}
