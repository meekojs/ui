import type { ComponentInfo } from '../../info'
import type { UILinkCardProps } from './types'

export default {
	group: 'actions',
	summary: 'Whole-card link',
	/** `UILinkCard`: `variant`, `color`, `radius` y `elevation` son sus valores de base. */
	defaults: ['variant', 'color', 'radius', 'elevation'],
} satisfies ComponentInfo<UILinkCardProps>
