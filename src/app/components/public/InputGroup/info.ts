import type { ComponentInfo } from '../../info'
import type { UIInputGroupProps } from './types'

export default {
	group: 'forms',
	summary: 'Field with text, icons or buttons around it; wraps `UIInput`, `UITextarea` or `<select>`',
	/**
	 * `UIInputGroup`: `class` llega a la caja del campo, y `ui` a sus slots (`base`, `top`, `start`, `control`, `end` y `bottom`).
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIInputGroupProps>
