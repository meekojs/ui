import type { ComponentInfo } from '../../info'
import type { UISparklineProps } from './types'

export default {
	group: 'data',
	summary: 'Inline mini chart',
	/**
	 * `UISparkline`, también el de `UIStat trend`: `class` llega al `<svg>`, y `ui` a `base`, `area` y `line`.
	 *
	 * @since 1.10.0
	 */
	defaults: [],
} satisfies ComponentInfo<UISparklineProps>
