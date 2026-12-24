import type { ComponentInfo } from '../../info'
import type { UIButtonGroupProps } from './types'

export default {
	group: 'actions',
	summary: 'Joins buttons, inputs and menu triggers',
	/**
	 * `UIButtonGroup`: `class` llega al `role="group"`, como la prop de la instancia.
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIButtonGroupProps>
