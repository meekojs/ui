import type { ComponentInfo } from '../../info'
import type { UISectionProps } from './types'

export default {
	group: 'structure',
	summary: 'Full-bleed page band with vertical rhythm and a centered container',
	/**
	 * `UISection`: `class` llega a la banda, y `ui` a sus partes (`base` y `container`).
	 *
	 * @since 1.18.0
	 */
	defaults: [],
} satisfies ComponentInfo<UISectionProps>
