import type { ComponentInfo } from '../../info'
import type { UIDateFieldProps } from './types'

export default {
	group: 'forms',
	summary: 'Segmented date field (day, month, year), the same in every browser',
	/**
	 * `UIDateField`: `class` llega al campo y `ui` a sus slots (`base`, `field`, `segment`, `literal` y `error`); el aspecto del campo (`variant`, `color`, `size` y `radius`) sale de `ui.defaults.input`.
	 *
	 * @since 1.16.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIDateFieldProps>
