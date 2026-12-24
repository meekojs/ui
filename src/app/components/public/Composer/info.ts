import type { ComponentInfo } from '../../info'
import type { UIComposerProps } from './types'

export default {
	group: 'conversation',
	summary: 'Chat message box: grows with its text, actions, attachments, send/stop',
	/**
	 * `UIComposer`: `class` llega a la raíz (el `<form>`), `ui` a sus slots (`base`, `field`, `attachments`, `input`,
	 * `toolbar`, `actions`, `submit` y `footer`), y `size` y `radius` son sus valores de base.
	 *
	 * @since 1.18.0
	 */
	defaults: ['size', 'radius'],
} satisfies ComponentInfo<UIComposerProps>
