import type { ComponentInfo } from '../../info'
import type { UITraceProps } from './types'

export default {
	group: 'conversation',
	summary: 'Process steps as a timeline (agent/tool steps)',
	/**
	 * `UITrace`: `class` llega a la raíz y `ui` a sus slots (`list`, `item`, `marker`, `line`, `title`, `detail`…).
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UITraceProps>
