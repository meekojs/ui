import type { ElementAttributes } from '@meekojs/meeko'

import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'
import type { InputOTPType } from '../../../utils/input-otp'

export type { InputOTPType }

/** Tamaño de las casillas: `sm`, `md` o `lg`, sobre los tokens `--ui-control-height-*`. */
export type UIInputOTPSize = 'sm' | 'md' | 'lg'

/**
 * Código de un solo uso, de seis cifras por defecto, mostrado como casillas: la verificación de un correo, un SMS o una
 * app de autenticación.
 *
 * El control es un único `<input>` (`autocomplete="one-time-code"`) puesto sobre las casillas, así que pegar, el
 * autocompletado de un SMS y el envío nativo funcionan como en cualquier campo. El valor es `model:value`. Lo que no
 * encaja con `type` o `pattern` se descarta, y al pegar `123-456` queda el código entero. Antes de hidratar se ve un
 * campo normal del mismo ancho.
 *
 * Con `<UIField>` toma su etiqueta, su error y `aria-describedby` (`id`, `invalid` y `describedBy`), y con `bind:field`
 * el campo de `useForm`.
 *
 * **Accesibilidad.** Los lectores de pantalla ven sólo el `<input>`: las casillas son dibujo. Dale nombre con
 * `<UIField>`, un `<label>` o `aria-label`.
 *
 * @since 1.15.0
 * @example `<UIInputOTP model:value="code" name="code" on:complete="verify" />`
 * @example `<UIInputOTP bind:groups="[3, 3]" type="alphanumeric" bind:invalid="failed.value" />`
 * @example `<UIField bind:field="form.field('code')" label="Código"><snippet name="default" params="id, describedBy"><UIInputOTP bind:field="form.field('code')" /></snippet></UIField>`
 */
export type UIInputOTPProps = Omit<ElementAttributes<'input'>, 'type' | 'value' | 'class' | 'maxlength' | 'pattern' | 'inputmode' | 'size'> &
	UIPartProps<
		'base' | 'groups' | 'group' | 'separator' | 'slot' | 'caret' | 'input',
		{
			/** Número de casillas del código; `6` por defecto, o la suma de `groups` si sólo se da ésta. */
			length?: number
			/**
			 * De qué se compone el código: `numeric` (cifras, con el teclado numérico) o `alphanumeric` (letras y
			 * cifras); `"numeric"` por defecto. Lo que no encaja se descarta al escribir y al pegar.
			 */
			type?: InputOTPType
			/**
			 * Expresión regular de un solo carácter del código (`[A-Z0-9]`), que sustituye a la de `type`. También es el
			 * `pattern` nativo del campo: `length` caracteres que la cumplen. Si no es una expresión válida se usa `type`.
			 */
			pattern?: string
			/**
			 * Tamaños de los grupos de casillas, con una línea entre ellos (`[3, 3]` para `123–456`). Lo que la lista
			 * no cubre forma un último grupo; sin ella, un solo grupo.
			 */
			groups?: readonly number[]
			/** Tamaño de las casillas: `sm`, `md` o `lg`, sobre las alturas de control; `"md"` por defecto. */
			size?: UIInputOTPSize
			/** Marca el código como inválido: `aria-invalid` y los bordes de peligro; `false` por defecto. */
			invalid?: boolean
			/** Identificadores de los mensajes de ayuda (`aria-describedby`). */
			describedBy?: string
			/**
			 * El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`,
			 * `aria-invalid` y `aria-describedby` que no lleguen por props.
			 */
			field?: UIFormField<string>
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
