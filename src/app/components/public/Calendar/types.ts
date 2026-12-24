import type { CalendarMode, CalendarModel, FirstWeekday } from '../../../lib/dates/calendar'
import type { UIPartProps } from '../../../types/theme'
import type { UIDateRangeValue } from '../DateRange/types'

export type { CalendarMode, CalendarModel, FirstWeekday, UIDateRangeValue }

/**
 * `<UICalendar>` es un calendario mensual siempre a la vista, para elegir una fecha, un rango o varias (`mode`). En un
 * formulario donde la fecha se escribe usa `<UIDatePicker>`, y para un rango con atajos y validación, `<UIDateRange>`.
 *
 * El modelo `model:value` es una fecha `YYYY-MM-DD` o `''` con `single`, un `{ from, to }` con `range` (el primer clic
 * fija el inicio y el segundo el final) y una lista con `multiple`. `model:month` (`YYYY-MM`) es el mes visible; sin
 * él, el de la fecha elegida o el de hoy. Nombres, números y primer día de la semana salen del idioma del documento. Al
 * pintar no lee el reloj: sin `today`, mes ni fecha, el servidor pinta la rejilla vacía y el mes aparece al montar. Sin
 * JavaScript no se maneja.
 *
 * Con dos meses, si no caben lado a lado, van uno debajo del otro; en táctil, los días son más altos.
 *
 * **Accesibilidad.** Cada mes es un `role="grid"` con un botón por fecha, y una sola es parada de `Tab`. Las flechas
 * mueven el foco por días y semanas, `Re Pág` y `Av Pág` por meses (con `Mayús`, por años), `Inicio` y `Fin` al
 * principio y al final de la semana, e `Intro` o `Espacio` eligen. El título del mes se anuncia al cambiar. Dale un
 * nombre con `label` o `labelledBy`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UICalendar label="Entrega" model:value="date" min="2026-01-01" bind:today="today" />
 * <UICalendar label="Periodo" mode="range" bind:numberOfMonths="2" model:value="period" bind:maxDays="31" />
 * <UICalendar label="Días libres" mode="multiple" model:value="days" bind:isDisabled="isWeekend" />
 * ```
 */
export type UICalendarProps<Mode extends CalendarMode = 'single'> = UIPartProps<
	'base' | 'months' | 'month' | 'header' | 'title' | 'nav' | 'navSpacer' | 'navIcon' | 'grid' | 'weekday' | 'cell' | 'day' | 'empty',
	{
		/** `single` (una fecha, por defecto), `range` (inicio y final) o `multiple` (cualquier número). Decide el tipo del modelo `value`. */
		mode?: Mode
		/** Con `single` o `multiple`, elegir de nuevo una fecha elegida no la suelta: siempre queda una. */
		required?: boolean
		/** Primera fecha que se puede elegir (`YYYY-MM-DD`); las anteriores quedan con `aria-disabled` y el botón del mes anterior se detiene. */
		min?: string
		/** Última fecha que se puede elegir (`YYYY-MM-DD`). */
		max?: string
		/** Con `range`, los días que puede tener el rango, contando el primero y el último; un segundo clic que lo supere empieza un rango nuevo. */
		maxDays?: number
		/** Fechas que no se pueden elegir además de las de `min` y `max`: recibe `YYYY-MM-DD`. Siguen siendo parada del teclado, con `aria-disabled`. */
		isDisabled?: (date: string) => boolean
		/**
		 * «Hoy» (`YYYY-MM-DD`): la fecha que lleva `aria-current="date"` y el mes inicial cuando no hay otro. Pásalo desde el
		 * servidor para que el HTML ya traiga el mes. Sin él, el componente nunca lee el reloj al pintar: sin mes ni fecha
		 * elegida pinta la rejilla sin fechas (`aria-busy`) y, al montar, usa la fecha local del navegador.
		 */
		today?: string
		/** Meses que se ven a la vez, uno o dos; `1` por defecto. */
		numberOfMonths?: 1 | 2
		/** Primer día de la semana, de `1` (lunes) a `7` (domingo). Por defecto, el del idioma del documento (`Intl.Locale#getWeekInfo`). */
		firstDay?: FirstWeekday
		/** Muestra las fechas de los meses vecinos en las semanas de los bordes. Por defecto sí con un mes y no con dos. */
		outsideDays?: boolean
		/** Siempre seis semanas por mes, para que el alto no cambie al pasar de mes; `true` por defecto. */
		fixedWeeks?: boolean
		/** Desactiva el calendario: no se elige nada ni se cambia de mes. */
		disabled?: boolean
		/** Nombre accesible del calendario (`aria-label` del grupo); por defecto, el mensaje `calendar.label`. */
		label?: string
		/** `id` de un título visible que nombra al calendario (`aria-labelledby`), en lugar de `label`. */
		labelledBy?: string
		/** `id` del elemento raíz. */
		id?: string
		/**
		 * Marca la fecha que es parada de `Tab` con `autofocus`: el foco entra en ella cuando el calendario se muestra en un
		 * popover o un diálogo, como hace `<UIDatePicker>`.
		 */
		autofocus?: boolean
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>

/**
 * Lo que `<UICalendar>` pasa a su evento `change`: la fecha elegida (`single`; `''` si se soltó), el rango completo
 * (`range`; sólo cuando tiene inicio y final) o la lista de fechas (`multiple`).
 *
 * @since 1.15.0
 * @example
 * ```ts
 * function save(value: CalendarModel<'range'>) {
 *   console.log(value.from, value.to)
 * }
 * ```
 */
export type UICalendarChange<Mode extends CalendarMode = CalendarMode> = CalendarModel<Mode>
