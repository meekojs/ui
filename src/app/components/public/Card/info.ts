import type { ComponentInfo } from '../../info'
import type { UICardProps } from './types'

export default {
	group: 'structure',
	summary: 'Card / colored surface',
	/** `UICard`: `variant`, `color`, `radius`, `elevation`, `padding`, `density` y `actionsWrap` son sus valores de base; un `padding` gana sobre `density`. */
	defaults: ['density', 'variant', 'color', 'radius', 'elevation', 'padding', 'actionsWrap'],
} satisfies ComponentInfo<UICardProps>
