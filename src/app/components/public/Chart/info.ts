import type { ComponentInfo } from '../../info'
import type { UIChartProps } from './types'

export default {
	group: 'data',
	summary: 'SVG bar/line/area/pie, no library',
	/**
	 * `UIChart`: `class` llega al `<figure>`, `ui` a sus slots y `size` es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UIChartProps<object>>
