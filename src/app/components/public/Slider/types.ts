import type { ElementAttributes } from '@meekojs/meeko'

import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'
import type { UIChoiceSize } from '../Checkbox/types'

/**
 * Elegir un número dentro de un rango arrastrando, cuando importa más la posición que la cifra exacta: un volumen o una
 * proporción. Para una cantidad exacta, `UINumberInput`.
 *
 * Es un `<input type="range">` nativo con `model` numérico, así que funciona en formularios; `min`, `max` y `step` son
 * los nativos, con un rango de 0 a 100. Sin valor empieza en 50, o en el extremo más cercano si el rango no lo incluye.
 * Con `field` se conecta a `useForm`. `showValue` escribe el valor junto a la etiqueta.
 *
 * **Accesibilidad.** El control va dentro de su `<label>`, y el teclado es el del navegador. Con una función en
 * `showValue`, el texto con formato se anuncia con `aria-valuetext`.
 *
 * @example `<UISlider label="Volumen" min="0" max="100" step="1" />`
 */
export type UISliderProps = Omit<ElementAttributes<'input'>, 'type' | 'value' | 'class' | 'size'> &
	UIPartProps<
		'base' | 'header' | 'label' | 'value' | 'input' | 'bubble',
		{
			/** Nombre del control, visible sobre la pista. */
			label: string
			/**
			 * Muestra el valor junto a la etiqueta: `true` para el número o una función que le da formato
			 * (`(value) => value + ' %'`), que también lo dice a los lectores de pantalla (`aria-valuetext`). Mientras se arrastra el
			 * pulgar, una burbuja (`bubble`) repite el valor sobre él.
			 *
			 * @since 2.1.0
			 */
			showValue?: boolean | ((value: number) => string)
			/**
			 * Estado de validación: pone `aria-invalid="true"` en el rango, como el campo de `field` cuando es inválido.
			 *
			 * @since 1.18.0
			 */
			invalid?: boolean
			/**
			 * Identificadores de los mensajes de ayuda: el `aria-describedby` del rango; gana al atributo y al de `field`.
			 *
			 * @since 1.18.0
			 */
			describedBy?: string
			/**
			 * El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`,
			 * `aria-invalid` y `aria-describedby` que no lleguen por props.
			 *
			 * @since 1.15.0
			 */
			field?: UIFormField<number>
			/**
			 * Altura de la fila y del rango, y grosor de la pista y el pulgar, de `xs` a `xl`, sobre los tokens `--ui-control-*`; `"md"` por defecto.
			 *
			 * @since 1.18.0
			 */
			size?: UIChoiceSize
			/** Clases adicionales del `<label>`; equivale a `ui.base`. */
			class?: string
		}
	>
