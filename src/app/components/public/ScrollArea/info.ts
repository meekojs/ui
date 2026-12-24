import type { ComponentInfo } from '../../info'
import type { UIScrollAreaProps } from './types'

export default {
	group: 'structure',
	summary: 'Scroll box with thin scrollbar',
	/**
	 * `UIScrollArea`: `class` llega a la caja, y `orientation` y `maxHeight` son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['orientation', 'maxHeight'],
} satisfies ComponentInfo<UIScrollAreaProps>
