import type { AnalyticsFeedback } from '@meekojs/meeko/analytics'

import type { UIPartProps } from '../../../types/theme'

/**
 * «¿Te ha sido útil?» al final de una página, con sí, no y un comentario opcional. Para recoger otras opiniones monta
 * tu propio formulario.
 *
 * Sin `send` envía la respuesta con `sendFeedback` de `@meekojs/meeko/analytics`, que necesita su plugin. El comentario
 * se escribe antes de responder, porque viaja con el sí o el no, y admite hasta 2000 caracteres. Sin JavaScript los
 * botones quedan desactivados. Los textos salen de los mensajes de UI (`pageFeedback`).
 *
 * **Accesibilidad.** Es una `<section>` nombrada por la pregunta, un `<h2>`. El agradecimiento o el fallo se anuncian
 * en una región `role="status"`, y tras un fallo se puede volver a responder.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIPageFeedback />
 * <UIPageFeedback title="¿Resolvió tu duda?" bind:comment="false" />
 * ```
 */
export type UIPageFeedbackProps = UIPartProps<
	'base' | 'question' | 'title' | 'answers',
	{
		/** La pregunta. */
		readonly title?: string
		/** Ofrece escribir un comentario, `true` por defecto. */
		readonly comment?: boolean
		/** Envía la respuesta y dice si se recibió, en lugar de `sendFeedback`. Si devuelve `false` o falla, se ofrece reintentar. */
		readonly send?: (feedback: AnalyticsFeedback) => boolean | Promise<boolean>
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
