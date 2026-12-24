import type { ComponentInfo } from '../../info'
import type { UIDatePickerProps } from './types'

export default {
	group: 'forms',
	summary: '`UIDateField` plus a calendar popover',
	/**
	 * `UIDatePicker`: `class` llega al `<input>`, `ui` a sus slots (`base`, `input`, `trigger` y `popover`) y `size` es su valor de base; el resto del aspecto del campo (`variant`, `color` y `radius`) sale de `ui.defaults.input`.
	 *
	 * @since 1.15.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UIDatePickerProps>
