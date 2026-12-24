import type { ComponentInfo } from '../../info'
import type { UIAccordionProps } from './types'

export default {
	group: 'data',
	summary: '`<details>` sections',
	/**
	 * `UIAccordion`: `class` llega al elemento raíz, y `layout` (`divided` o `card`) es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['layout'],
} satisfies ComponentInfo<UIAccordionProps>
