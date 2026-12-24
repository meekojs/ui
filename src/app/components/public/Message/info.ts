import type { ComponentInfo } from '../../info'
import type { UIMessageProps } from './types'

export default {
	group: 'conversation',
	summary: 'Message layout',
	/**
	 * `UIMessage`: `class` llega al `<article>`, y `align` es su valor de base; `ui` añade clases a sus slots.
	 *
	 * @since 1.15.0
	 */
	defaults: ['align'],
} satisfies ComponentInfo<UIMessageProps>
