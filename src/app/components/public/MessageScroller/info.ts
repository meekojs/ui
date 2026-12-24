import type { ComponentInfo } from '../../info'
import type { UIMessageScrollerProps } from './types'

export default {
	group: 'conversation',
	summary: 'Conversation box (`role="log"`)',
	/**
	 * `UIMessageScroller`: `class` llega a la raíz, y `ui` a sus slots (`base`, `scroller`, `list`, `sentinel`, `controls`,
	 * `button`, `count`, `loading` e `indicator`); `position` y `maxHeight` son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['position', 'maxHeight'],
} satisfies ComponentInfo<UIMessageScrollerProps>
