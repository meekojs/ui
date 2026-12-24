import type { ElementAttributes } from '@meekojs/meeko'

import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'
import type { UIInputSize } from '../Input/types'

/**
 * Una muestra de `<UIColorInput>`: un color que se elige de un solo gesto.
 *
 * @since 2.4.0
 * @example
 * ```ts
 * const swatches: UIColorSwatch[] = [{ value: '#ede6cf', label: 'Crema' }, { value: '#1b3a4b' }]
 * ```
 */
export interface UIColorSwatch {
	/** El color, `#rrggbb` (o `#rgb`, que se completa); uno que no lo sea no se muestra. Se compara y se guarda en minúsculas. */
	readonly value: string
	/** Nombre accesible de la muestra y su ayuda al pasar el puntero; sin él, su valor hexadecimal. */
	readonly label?: string
}

/**
 * Campo para elegir un color: el `<input type="color">` del sistema con su valor en hexadecimal al lado y, con
 * `swatches`, una fila de colores sugeridos. No admite canal alfa.
 *
 * El `model` es un `string`: `#rrggbb` en minúsculas, o `""` si no hay color. El selector del navegador no puede estar
 * vacío (enseñaría negro), así que sin color dibuja una raya y el texto lo dice; con `clearable`, un botón vuelve a
 * vaciarlo. Con `name` se envía un `<input type="hidden">` con el valor, `""` incluido, y ni el selector ni las
 * muestras entran en el envío. `required` no valida un campo sin color: exígelo en el esquema de `useForm`.
 *
 * Dentro de `<UIField>` o con `useForm` funciona como `<UIInput>`: `bind:field` da el `id` del selector, el `name`, el
 * valor, `aria-invalid` y `aria-describedby`.
 *
 * **Accesibilidad.** Las muestras son radios nativos de un grupo con nombre: el tabulador entra al grupo, las flechas
 * cambian de muestra y cada una se llama como su `label`. El selector necesita su etiqueta (`<UIField>`, un `<label>` o
 * `aria-label`). Al vaciar, el foco vuelve a él.
 *
 * @since 2.4.0
 * @example
 * ```html
 * <UIColorInput name="accent" model="accent" bind:swatches="[{ value: '#ede6cf', label: 'Crema' }]" clearable />
 * <UIField label="Color de la marca" bind:field="form.field('color')">
 *   <snippet name="default" params="id, describedBy">
 *     <UIColorInput bind:field="form.field('color')" bind:describedBy="describedBy" clearable />
 *   </snippet>
 * </UIField>
 * ```
 */
export type UIColorInputProps = Omit<ElementAttributes<'input'>, 'class' | 'size' | 'type' | 'value'> &
	UIPartProps<
		'base' | 'swatches' | 'swatch' | 'custom' | 'pick' | 'picker' | 'value' | 'clear',
		{
			/** Colores sugeridos, en una fila antes del selector; el que coincide con el valor queda marcado. */
			swatches?: readonly UIColorSwatch[]
			/** Muestra un botón que vacía el color mientras hay uno. */
			clearable?: boolean
			/** Alto del campo y tamaño de las muestras, de `xs` a `xl`, sobre los tokens `--ui-control-*`; `"md"` por defecto. */
			size?: UIInputSize
			/** Marca el campo como inválido. */
			invalid?: boolean
			/** Identificadores de los mensajes de ayuda. */
			describedBy?: string
			/** El campo de `useForm` (`form.field('x')`): su señal, un `string`, sustituye al modelo, y da el `id`, el `name`, `aria-invalid` y `aria-describedby` que no lleguen por props. */
			field?: UIFormField<string>
			/** Nombre accesible del grupo de muestras; por defecto, el mensaje `colorInput.swatches`. */
			swatchesLabel?: string
			/** Nombre accesible del botón que vacía el color; por defecto, el mensaje `colorInput.clear`. */
			clearLabel?: string
			/** Clases adicionales de la fila; equivale a `ui.base`. */
			class?: string
		}
	>
