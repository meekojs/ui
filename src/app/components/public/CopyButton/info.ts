import type { ComponentInfo } from '../../info'
import type { UICopyButtonProps } from './types'

export default {
	group: 'actions',
	summary: 'Copy to clipboard',
	/**
	 * `UICopyButton`: `class` llega al botón, y `variant`, `color`, `size` y `radius` son sus valores de base.
	 *
	 * @since 1.10.0
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UICopyButtonProps>
