import type { ComponentInfo } from '../../info'
import type { UITextareaProps } from './types'

export default {
	group: 'forms',
	summary: 'Multiline input',
	/**
	 * `UITextarea`: `class` llega al `<textarea>`, y `variant`, `color`, `size` y `radius` son sus valores de base, como en `input`.
	 *
	 * @since 1.16.0 admite `variant`, `color`, `size` y `radius`.
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UITextareaProps>
