import type { ComponentInfo } from '../../info'
import type { UIBadgeProps } from './types'

export default {
	group: 'actions',
	summary: 'Badge / chip',
	/**
	 * `UIBadge`: `class` llega a la etiqueta, y `variant`, `color` y `radius` son sus valores de base.
	 *
	 * @since 1.12.0 `variant`, `color` y `radius`.
	 */
	defaults: ['variant', 'color', 'radius'],
} satisfies ComponentInfo<UIBadgeProps>
