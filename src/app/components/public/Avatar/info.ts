import type { ComponentInfo } from '../../info'
import type { UIAvatarProps } from './types'

export default {
	group: 'actions',
	summary: 'Avatar with fallback',
	/**
	 * `UIAvatar`: `class` llega a la caja, y `size`, `variant`, `color` y `radius` son sus valores de base.
	 *
	 * @since 1.10.0
	 * @since 1.12.0 `variant`, `color` y `radius` sustituyen a `shape`.
	 */
	defaults: ['size', 'variant', 'color', 'radius'],
} satisfies ComponentInfo<UIAvatarProps>
