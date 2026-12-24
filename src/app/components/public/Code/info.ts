import type { ComponentInfo } from '../../info'
import type { UICodeProps } from './types'

export default {
	group: 'actions',
	summary: 'Inline `<code>`',
	/**
	 * `UICode`: `class` llega al `<code>`, y `variant`, `color` y `size` son sus valores de base.
	 *
	 * @since 1.18.0
	 */
	defaults: ['variant', 'color', 'size'],
} satisfies ComponentInfo<UICodeProps>
