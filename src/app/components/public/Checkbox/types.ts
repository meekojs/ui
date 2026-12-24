import type { ElementAttributes } from '@meekojs/meeko'

import type { UISize } from '../../../lib/theme/look'
import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'

/**
 * Tamaño de una casilla, un interruptor o un rango, de `xs` a `xl`.
 *
 * @internal
 */
export type UIChoiceSize = UISize

/**
 * Props propias de una casilla y de un interruptor.
 *
 * @internal
 */
export interface UIChoiceOwnProps {
	/** Etiqueta visible y accesible. */
	label: string
	/** Ayuda asociada al control. */
	description?: string
	/**
	 * Oculta el texto de `label`: no se escribe en el DOM y pasa a ser el `aria-label` del control, que sigue teniendo
	 * nombre accesible, como en una casilla de una fila de tabla (así `textContent` y Ctrl+F de la tabla no lo recogen). La `description`, si hay, se sigue viendo.
	 *
	 * @since 1.18.0
	 */
	hideLabel?: boolean
	/** Marca el control como inválido (`aria-invalid`), sin mensaje; para explicar por qué, `error`. */
	invalid?: boolean
	/**
	 * Mensaje de validación, debajo del texto; marca el control como inválido. Sin él se muestra el de `field`, salvo con
	 * `describedBy` o `hideLabel`, que indican que el mensaje ya está en otro sitio (un `<UIField>`, por ejemplo).
	 *
	 * @since 2.1.0
	 */
	error?: string
	/** `id` de otros textos de ayuda de la app, que se suman a `aria-describedby`. */
	describedBy?: string
	/**
	 * El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`,
	 * `aria-invalid` y `aria-describedby` que no lleguen por props. Admite el campo de una clave opcional
	 * (`boolean | undefined`), que se pinta desmarcado mientras vale `undefined`.
	 *
	 * @since 1.15.0
	 */
	field?: UIFormField<boolean | undefined>
	/**
	 * Tamaño de la fila, la casilla o la pista, de `xs` a `xl`, sobre los tokens `--ui-control-*`; `"md"` por defecto.
	 *
	 * @since 1.18.0
	 */
	size?: UIChoiceSize
	/** Clases adicionales del elemento raíz (`<label>`); equivale a `ui.base`. */
	class?: string
}

/** Props propias de una casilla, además de las que comparte con un interruptor. */
interface UICheckboxOwnProps extends UIChoiceOwnProps {
	/**
	 * Estado mixto: ni marcada ni desmarcada, con una raya. Pone la propiedad `indeterminate` del `<input>` (que ningún
	 * atributo expresa) y `aria-checked="mixed"`, que ya viene en el HTML del servidor. Pulsar la casilla lo resuelve como
	 * el control nativo: la marca o la desmarca y el estado mixto desaparece, hasta que la prop vuelva a ponerlo.
	 *
	 * @since 1.18.0
	 */
	indeterminate?: boolean
}

/**
 * Casilla nativa para aceptar algo o marcar varias opciones de una lista, con un modelo booleano. Para un ajuste que se
 * aplica al momento, `UISwitch`; para elegir una sola opción entre varias, `UIRadioGroup`.
 *
 * Con `field` se conecta a `useForm` sin modelo. El mensaje de `error`, o el del campo, se pinta debajo del texto; con
 * `describedBy` o `hideLabel` el del campo no se repite. El estado `indeterminate` se dibuja al hidratar. Los demás
 * atributos, como `name` o `required`, llegan al `<input>`.
 *
 * **Accesibilidad.** Es un `<input type="checkbox">` dentro de su `<label>`, así que pulsar el texto la marca. `label`
 * es su nombre y `description` y el error, su descripción; el error se anuncia como `alert`. Con `required`, el
 * asterisco no se lee.
 *
 * @example `<UICheckbox label="Aceptar" name="accepted" />`
 * @example `<UICheckbox label="Seleccionar todo" bind:indeterminate="someChosen.value" model="allChosen" />`
 * @example `<UICheckbox label="Seleccionar fila" hideLabel model="chosen" />`
 */
export type UICheckboxProps = Omit<ElementAttributes<'input'>, 'type' | 'checked' | 'class' | 'size'> & UIPartProps<'base' | 'input' | 'content' | 'description' | 'error', UICheckboxOwnProps>
