import type { ComponentInfo } from '../../info'
import type { UIColorInputProps } from './types'

export default {
	group: 'forms',
	summary: 'Native color picker with its hex value, optional swatches and a clear button; `model` is `#rrggbb` or `""`',
	/**
	 * `UIColorInput`: `class` llega a la fila, `ui` a sus slots (`base`, `swatches`, `swatch`, `custom`, `pick`, `picker`, `value`
	 * y `clear`) y `size` es su valor de base.
	 *
	 * @since 2.4.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UIColorInputProps>
