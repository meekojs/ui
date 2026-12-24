import type { ComponentInfo } from '../../info'
import type { UIMenuProps } from './types'

export default {
	group: 'feedback',
	summary: 'Dropdown menu',
	/**
	 * `class` llega a la lista del menú, como la prop de la instancia.
	 *
	 * @since 1.10.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIMenuProps>
