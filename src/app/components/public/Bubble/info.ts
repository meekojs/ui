import type { ComponentInfo } from '../../info'
import type { UIBubbleProps } from './types'

export default {
	group: 'conversation',
	summary: 'Message bubble',
	/**
	 * `UIBubble`: `class` llega a la raíz, y `variant` y `align` son sus valores de base; `ui` añade clases a `base`, `content`, `toggle` y `reactions`.
	 *
	 * @since 1.15.0
	 */
	defaults: ['variant', 'align'],
} satisfies ComponentInfo<UIBubbleProps>
