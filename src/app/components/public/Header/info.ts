import type { ComponentInfo } from '../../info'
import type { UIHeaderProps } from './types'

export default {
	group: 'structure',
	summary: 'Site header',
	/**
	 * `UIHeader`: `class` llega a la raíz, `ui` a sus slots y `menuMode` (`dropdown` o `drawer`) es cómo se abre su menú
	 * de pantallas estrechas; la prop de la instancia gana.
	 *
	 * @since 1.18.0
	 */
	defaults: ['menuMode'],
} satisfies ComponentInfo<UIHeaderProps>
