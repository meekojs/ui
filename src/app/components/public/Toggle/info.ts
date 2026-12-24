import type { ComponentInfo } from '../../info'
import type { UIToggleProps } from './types'

export default {
	group: 'actions',
	summary: 'Two-state button',
	/**
	 * `UIToggle`: `class` llega al botón, y `variant`, `color`, `size` y `radius` son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIToggleProps>
