import type { ComponentInfo } from '../../info'
import type { UINumberInputProps } from './types'

export default {
	group: 'forms',
	summary: 'Native number input with decrease/increase buttons; `model` is `number | null` (`string` with `modelAs="string"`)',
	/**
	 * `UINumberInput`: `class` llega al `<input>`, `ui` a sus slots (`base`, `input`, `stepper` y `button`) y `size`
	 * es su valor de base; el resto del aspecto del campo (`variant`, `color` y `radius`) sale de `ui.defaults.input`.
	 *
	 * @since 1.18.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UINumberInputProps>
