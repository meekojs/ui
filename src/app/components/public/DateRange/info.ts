import type { ComponentInfo } from '../../info'
import type { UIDateRangeProps } from './types'

export default {
	group: 'forms',
	summary: 'Two `UIDateField` dates plus a range calendar and presets in a popover',
	/**
	 * `UIDateRange`: `class` llega al `<fieldset>`, como la prop de la instancia.
	 *
	 * @since 1.11.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UIDateRangeProps>
