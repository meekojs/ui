import type { ComponentInfo } from '../../info'
import type { UIIconButtonProps } from './types'

export default {
	group: 'actions',
	summary: 'Icon-only button',
	/**
	 * `UIIconButton`: `class` llega al botón o al enlace, y `variant`, `color`, `size` y `radius` son sus valores de base.
	 *
	 * @since 1.10.0
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIIconButtonProps>
