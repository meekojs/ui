import type { ComponentInfo } from '../../info'
import type { UIInputOTPProps } from './types'

export default {
	group: 'forms',
	summary: 'One-time code boxes over one `<input>`',
	/**
	 * `UIInputOTP`: `class` llega al elemento raíz, y `size` es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['size'],
} satisfies ComponentInfo<UIInputOTPProps>
