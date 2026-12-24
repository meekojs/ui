import type { ComponentInfo } from '../../info'
import type { UIMarkerProps } from './types'

export default {
	group: 'conversation',
	summary: 'System note or live status line',
	/**
	 * `UIMarker`: `class` llega a la raíz, y `variant` es su valor de base; `ui` añade clases a `base`, `icon`, `label` y `dots`.
	 *
	 * @since 1.15.0
	 */
	defaults: ['variant'],
} satisfies ComponentInfo<UIMarkerProps>
