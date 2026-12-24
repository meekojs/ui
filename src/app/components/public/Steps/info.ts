import type { ComponentInfo } from '../../info'
import type { UIStepsProps } from './types'

export default {
	group: 'data',
	summary: 'Steps of a process as an `<ol>`',
	/**
	 * `UISteps`: `variant`, `orientation`, `size` y `color` de base; `class` llega al `<ol>` y `ui` a sus slots.
	 *
	 * @since 1.18.0
	 */
	defaults: ['color', 'orientation', 'size', 'variant'],
} satisfies ComponentInfo<UIStepsProps>
