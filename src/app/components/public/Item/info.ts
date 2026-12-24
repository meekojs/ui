import type { ComponentInfo } from '../../info'
import type { UIItemProps } from './types'

export default {
	group: 'structure',
	summary: 'Row with media, title, description, actions',
	/**
	 * `UIItem`: `class` llega a la fila, y `variant` y `size` son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['variant', 'size'],
} satisfies ComponentInfo<UIItemProps>
