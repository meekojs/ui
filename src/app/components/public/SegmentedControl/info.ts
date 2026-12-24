import type { ComponentInfo } from '../../info'
import type { UISegmentedControlProps } from './types'

export default {
	group: 'forms',
	summary: 'Segmented single choice',
	/**
	 * `size` de base; la prop de la instancia gana sobre él.
	 *
	 * @since 1.10.0
	 */
	defaults: ['radius', 'size'],
} satisfies ComponentInfo<UISegmentedControlProps>
