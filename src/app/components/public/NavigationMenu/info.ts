import type { ComponentInfo } from '../../info'
import type { UINavigationMenuProps } from './types'

export default {
	group: 'navigation',
	summary: 'Site nav with dropdown panels',
	/**
	 * `UINavigationMenu`: `class` llega a la navegación, y `ui` a sus slots (`base`, `list`, `item`, `link`, `trigger`,
	 * `chevron`, `panel`, `grid`, `entry`, `title`, `description` y `icon`).
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UINavigationMenuProps>
