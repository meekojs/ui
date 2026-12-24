import type { ComponentInfo } from '../../info'
import type { UIContextMenuProps } from './types'

export default {
	group: 'feedback',
	summary: '`UIMenu` on right click; `ref:` exposes `openAt(x, y)`',
	/**
	 * `UIContextMenu`: `class` llega a la zona que abre el menú, como la prop de la instancia.
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIContextMenuProps>
