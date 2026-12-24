import type { ComponentInfo } from '../../info'
import type { UIToggleGroupProps } from './types'

export default {
	group: 'actions',
	summary: 'Single/multiple toggle bar',
	/**
	 * `UIToggleGroup`: `class` llega al `role="group"`, `ui` a sus slots (`base`, `item` e `icon`), y `variant`, `color`,
	 * `size` y `radius` son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIToggleGroupProps>
