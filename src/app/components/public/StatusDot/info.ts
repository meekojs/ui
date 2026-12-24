import type { ComponentInfo } from '../../info'
import type { UIStatusDotProps } from './types'

export default {
	group: 'data',
	summary: 'Status dot, decorative unless it has `label`',
	/**
	 * `UIStatusDot`: `color` y `size` de base; `class` llega al punto y `ui` a `base` y `ping`.
	 *
	 * @since 1.18.0
	 */
	defaults: ['color', 'size'],
} satisfies ComponentInfo<UIStatusDotProps>
