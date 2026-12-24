import type { ElementAttributes } from '@meekojs/meeko'

import type { FirstWeekday } from '../../../lib/dates/calendar'
import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'
import type { UIInputColor, UIInputRadius, UIInputSize, UIInputVariant } from '../Input/types'
import type { PopoverPlacement } from '../Popover/types'

/**
 * `<UIDatePicker>` es un campo de fecha que se escribe por segmentos, como `<UIDateField>`, con un botón que abre un
 * `<UICalendar>`. Si basta con escribirla (una fecha de nacimiento), usa `<UIDateField>`; para un rango,
 * `<UIDateRange>`, y para un calendario siempre a la vista, `<UICalendar>`.
 *
 * El valor es un texto `YYYY-MM-DD` o `''` y se enlaza con `model`, o con `bind:field` a `useForm`; con `name` se envía
 * con el `<form>`, que valida `min`, `max` y `required`. Sin JavaScript la fecha se ve pero no se edita, y el botón
 * espera invisible. Con `disabled` o `readonly`, el botón se desactiva. El calendario se coloca donde quepa.
 *
 * **Accesibilidad.** El botón abre un diálogo: el foco entra en la fecha elegida o la de partida del calendario, con su
 * teclado. Elegir una fecha la escribe en el campo, cierra y devuelve el foco al botón; `Esc` también cierra y lo
 * devuelve, y un clic fuera cierra. Da nombre al campo con `<UIField>` o `aria-label`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIDatePicker name="birthday" model="birthday" max="2026-12-31" />
 * <UIField label="Entrega" bind:field="form.field('delivery')">
 *   <snippet name="default" params="id, describedBy">
 *     <UIDatePicker bind:field="form.field('delivery')" bind:describedBy="describedBy" min="2026-01-01" />
 *   </snippet>
 * </UIField>
 * ```
 */
export type UIDatePickerProps = Omit<ElementAttributes<'input'>, 'type' | 'value' | 'class'> &
	UIPartProps<
		'base' | 'input' | 'trigger' | 'popover',
		{
			/** Tratamiento visual del campo: `outline` (por defecto), `surface`, `soft` o `ghost`, como en `<UIInput>`. */
			variant?: UIInputVariant
			/** Color del campo, como en `<UIInput>`; `"neutral"` por defecto. */
			color?: UIInputColor
			/** Alto del campo y ancho del botón, de `xs` a `xl`; `"md"` por defecto. */
			size?: UIInputSize
			/** Radio del contorno, de `none` a `full`; `"md"` por defecto. */
			radius?: UIInputRadius
			/** Marca el campo como inválido. */
			invalid?: boolean
			/** `id` de los textos que describen el campo (`aria-describedby`). */
			describedBy?: string
			/** El campo de `useForm` (`form.field('x')`): su señal sustituye al modelo, y da el `id`, el `name`, `aria-invalid` y `aria-describedby` que no lleguen por props. */
			field?: UIFormField<string>
			/**
			 * «Hoy» (`YYYY-MM-DD`) del calendario: la fecha con `aria-current="date"` y el mes en que se abre si el campo está vacío.
			 * Pásalo desde el servidor si quieres el mismo día en el HTML; sin él, el calendario usa la fecha local al montar.
			 */
			today?: string
			/** Fechas que el calendario no deja elegir, además de las de `min` y `max`: recibe `YYYY-MM-DD`. Una fecha así escrita a mano se acepta. */
			isDisabled?: (date: string) => boolean
			/** Meses que muestra el calendario, uno o dos; `1` por defecto. */
			numberOfMonths?: 1 | 2
			/** Primer día de la semana del calendario, de `1` (lunes) a `7` (domingo); por defecto, el del idioma. */
			firstDay?: FirstWeekday
			/** Dónde se abre el calendario respecto al botón; `"bottom-end"` por defecto. */
			placement?: PopoverPlacement
			/** Nombre accesible del botón que abre el calendario; por defecto, el mensaje `datePicker.open`. */
			openLabel?: string
			/** Nombre accesible del calendario del popover; por defecto, el mensaje `datePicker.calendar`. */
			calendarLabel?: string
			/** Clases adicionales del campo de `<UIDateField>`; equivale a `ui.input`. */
			class?: string
		}
	>
