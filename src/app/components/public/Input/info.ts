import type { ComponentInfo } from '../../info'
import type { UIInputProps } from './types'

export default {
	group: 'forms',
	summary: 'Text input',
	/** `UIInput`: `class` llega al `<input>`, y `variant`, `color`, `size` y `radius` son sus valores de base. */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIInputProps>
