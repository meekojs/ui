import type { ElementAttributes } from '@meekojs/meeko'

import type { UIColor, UIRadius, UISize } from '../../../lib/theme/look'
import type { UIFormField } from '../../../types/forms'

/** Tratamiento visual de un campo: `outline`, `surface`, `soft` o `ghost`. */
export type UIInputVariant = 'outline' | 'surface' | 'soft' | 'ghost'
/** Color de un campo: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la superficie en la que está. */
export type UIInputColor = UIColor
/** Tamaño de un campo, de `xs` a `xl`, sobre los tokens `--ui-control-*`. */
export type UIInputSize = UISize
/** Radio del contorno de un campo, de `none` a `full`. */
export type UIInputRadius = UIRadius

/**
 * Campo de texto de una línea sobre el `<input>` nativo, con el valor en `model`. Para varias líneas, `UITextarea`;
 * para un número con botones de más y menos, `UINumberInput`; para una fecha igual en todos los navegadores,
 * `UIDateField`.
 *
 * El modelo es siempre el texto del control, también con `type="number"`. Sin `variant`, `color`, `size` ni `radius`
 * (ni `ui.defaults.input`) es `outline`, `neutral`, `md` y `md`. Con `type="password"` y `reveal`, un botón al final
 * muestra u oculta la contraseña y espera invisible hasta hidratar. Los demás atributos llegan al `<input>`.
 *
 * **Accesibilidad.** No trae etiqueta: ponla con `<UIField>`, un `<label>` o `aria-label`. El botón de `reveal` no
 * envía el formulario y su nombre cambia con el estado.
 *
 * @example `<UIInput type="date" name="date" />`
 * @example `<UIInput type="password" name="password" autocomplete="current-password" reveal />`
 * @example `<UIInput name="q" variant="soft" color="primary" size="lg" radius="full" />`
 */
export type UIInputProps = Omit<ElementAttributes<'input'>, 'type' | 'value' | 'class'> & {
	/**
	 * Tipo nativo del campo. Con `number`, `time` y `month`, el modelo sigue siendo el texto del control
	 * (`'42'`, `'09:30'`, `'2026-11'`, o `''` vacío o a medio escribir), como el `model` de un `<input>`:
	 * conviértelo donde lo uses. `min`, `max`, `step` e `inputmode` son los atributos nativos.
	 *
	 * @since 1.10.0 admite `number`, `time` y `month`.
	 */
	type?: 'text' | 'email' | 'password' | 'search' | 'url' | 'tel' | 'number' | 'date' | 'datetime-local' | 'time' | 'month'
	/**
	 * Tratamiento visual: `outline` (el campo de siempre), `surface`, `soft` o `ghost` (sin caja hasta el puntero o el foco);
	 * `"outline"` por defecto.
	 */
	variant?: UIInputVariant
	/**
	 * Color del fondo y del texto: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o
	 * `auto`, el acento de la superficie en la que está el campo; `"neutral"` por defecto. El borde sigue siendo
	 * el de los controles de su contexto.
	 */
	color?: UIInputColor
	/**
	 * Alto y relleno del control, de `xs` a `xl`, sobre los tokens `--ui-control-*`; `"md"` por defecto.
	 */
	size?: UIInputSize
	/**
	 * Radio del contorno, de `none` a `full`; `"md"` por defecto.
	 */
	radius?: UIInputRadius
	/** Marca el campo como inválido: `aria-invalid` y el borde de error. */
	invalid?: boolean
	/** Identificadores de los mensajes de ayuda. */
	describedBy?: string
	/**
	 * El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`,
	 * `aria-invalid` y `aria-describedby` que no lleguen por props.
	 *
	 * @since 1.15.0
	 */
	field?: UIFormField<string>
	/**
	 * Con `type="password"`, un botón (`type="button"`) al final del campo que lo cambia entre contraseña y texto;
	 * su nombre accesible cambia con el estado y no lleva `aria-pressed`. Espera invisible hasta hidratar. Con otro `type` no hace nada; `false` por defecto.
	 *
	 * @since 1.10.0
	 */
	reveal?: boolean
	/**
	 * Nombre accesible del botón de `reveal` con la contraseña oculta; por defecto, el mensaje `input.show`.
	 *
	 * @since 1.10.0
	 */
	showLabel?: string
	/**
	 * Nombre accesible del botón de `reveal` con la contraseña a la vista; por defecto, el mensaje `input.hide`.
	 *
	 * @since 1.10.0
	 */
	hideLabel?: string
	/** Clases adicionales del `<input>`. */
	class?: string
}
