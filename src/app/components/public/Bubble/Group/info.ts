import type { ComponentInfo } from '../../../info'
import type { UIBubbleGroupProps } from './types'

export default {
	group: 'conversation',
	summary: 'Bubbles from one author',
	/**
	 * `UIBubbleGroup`: `class` llega al `<div>`, y `align` es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['align'],
} satisfies ComponentInfo<UIBubbleGroupProps>
