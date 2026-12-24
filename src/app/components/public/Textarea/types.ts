import type { ElementAttributes } from '@meekojs/meeko'

import type { UIFormField } from '../../../types/forms'
import type { UIInputColor, UIInputRadius, UIInputSize, UIInputVariant } from '../Input/types'

/**
 * Campo de texto de varias líneas, para comentarios o descripciones. Para una sola línea, `<UIInput>`.
 *
 * Es un `<textarea>` nativo con `model` y el aspecto de `<UIInput>`: sin props, `outline`, `neutral`, tamaño y radio
 * `md`. El tamaño da el relleno y el texto, no el alto: el mínimo sale de `--ui-space-24` y de `rows`, y el usuario
 * puede alargarla, salvo con `autoGrow`, que la hace crecer con su texto. Con `field` se conecta a `useForm`. Los demás
 * atributos llegan al `<textarea>`.
 *
 * **Accesibilidad.** No pinta etiqueta: nómbralo con `<UIField>`, un `<label>` o `aria-label`. `invalid` pone
 * `aria-invalid` y `describedBy`, `aria-describedby`.
 *
 * @example `<UITextarea name="comment" rows="4" />`
 * @example `<UITextarea name="comment" variant="soft" size="sm" radius="lg" />`
 */
export type UITextareaProps = Omit<ElementAttributes<'textarea'>, 'value' | 'class'> & {
	/**
	 * Tratamiento visual: `outline` (el campo de siempre), `surface`, `soft` o `ghost` (sin caja hasta el puntero o el foco);
	 * `"outline"` por defecto.
	 *
	 * @since 1.18.0
	 */
	variant?: UIInputVariant
	/**
	 * Color del fondo y del texto: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o
	 * `auto`, el acento de la superficie en la que está el campo; `"neutral"` por defecto. El borde sigue siendo
	 * el de los controles de su contexto.
	 *
	 * @since 1.18.0
	 */
	color?: UIInputColor
	/**
	 * Relleno y texto de un campo de ese tamaño, de `xs` a `xl`, sobre los tokens `--ui-control-*`, sin su alto;
	 * `"md"` por defecto.
	 *
	 * @since 1.18.0
	 */
	size?: UIInputSize
	/**
	 * Radio del contorno, de `none` a `full`; `"md"` por defecto.
	 *
	 * @since 1.18.0
	 */
	radius?: UIInputRadius
	/**
	 * Hace que el área crezca con su texto, sin barra de desplazamiento, y que no pueda alargarse a mano. Usa
	 * `field-sizing: content` donde el navegador lo conoce y, donde no, mide el texto con script; `rows` y `min-height`
	 * siguen dando el alto mínimo y `maxRows` o `max-height` el máximo, a partir del cual se desplaza; `false` por
	 * defecto.
	 *
	 * @since 1.18.0
	 */
	autoGrow?: boolean
	/**
	 * Con `autoGrow`, las líneas a las que deja de crecer; a partir de ahí se desplaza. Un entero de al menos uno; sin
	 * él, el alto sólo lo limita un `max-height`.
	 *
	 * @since 2.0.0
	 */
	maxRows?: number
	/** Estado de validación: pone `aria-invalid="true"`. */
	invalid?: boolean
	/**
	 * Identificadores de los mensajes de ayuda o de error: el `aria-describedby` del área; gana al atributo y al de
	 * `field`.
	 */
	describedBy?: string
	/**
	 * El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`,
	 * `aria-invalid` y `aria-describedby` que no lleguen por props.
	 *
	 * @since 1.15.0
	 */
	field?: UIFormField<string>
	/** Clases adicionales del `<textarea>`. */
	class?: string
}
