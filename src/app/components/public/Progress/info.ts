import type { ComponentInfo } from '../../info'
import type { UIProgressProps } from './types'

export default {
	group: 'data',
	summary: 'Progress bar, indeterminate without `value`',
	/**
	 * `UIProgress`: `color`, `size` y `variant` de base; `class` llega a la pista y `ui` a `base` e `indicator`.
	 *
	 * @since 1.18.0
	 */
	defaults: ['color', 'size', 'variant'],
} satisfies ComponentInfo<UIProgressProps>
