import type { ComponentInfo } from '../../info'
import type { UICarouselProps } from './types'

export default {
	group: 'data',
	summary: 'Scroll-snap carousel',
	/**
	 * `UICarousel`: `class` llega a la región, y `orientation` es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['orientation'],
} satisfies ComponentInfo<UICarouselProps>
