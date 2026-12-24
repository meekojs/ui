import type { ComponentInfo } from '../../info'
import type { UIResizableProps } from './types'

export default {
	group: 'structure',
	summary: 'Resizable split panels',
	/**
	 * `UIResizable`: `class` llega al grupo, y `orientation` es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['orientation'],
} satisfies ComponentInfo<UIResizableProps>
