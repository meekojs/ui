import type { ComponentInfo } from '../../info'
import type { UIFormErrorsProps } from './types'

export default {
	group: 'forms',
	summary: 'Summary of the errors of a useForm after a failed submit, with a link to each field',
	/**
	 * `UIFormErrors`: `class` llega al `<UIAlert>` y `ui`, a sus slots (`base`, `list` y `link`).
	 *
	 * @since 2.1.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIFormErrorsProps>
