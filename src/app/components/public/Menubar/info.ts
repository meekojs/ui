import type { ComponentInfo } from '../../info'
import type { UIMenubarProps } from './types'

export default {
	group: 'navigation',
	summary: 'App menu bar',
	/**
	 * `UIMenubar`: `class` llega a la barra, y `ui` a sus slots (`base`, `wrapper`, `trigger`, `menu`, `submenu`, `item`,
	 * `icon`, `label`, `shortcut`, `separator`, `group`, `groupLabel`, `indicator` y `chevron`).
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIMenubarProps>
