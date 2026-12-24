import type { ComponentInfo } from '../../info'
import type { UISplitViewProps } from './types'

export default {
	group: 'structure',
	summary: 'List and detail of the chosen row over a `UICard`',
	/**
	 * `UISplitView`: `class` llega a la card, y `ui` a `base` y `body` (los de la card) y a los paneles.
	 *
	 * @since 1.18.0
	 */
	defaults: [],
} satisfies ComponentInfo<UISplitViewProps>
