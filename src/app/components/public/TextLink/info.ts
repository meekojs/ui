import type { ComponentInfo } from '../../info'
import type { UITextLinkProps } from './types'

export default {
	group: 'actions',
	summary: 'Text link inside a paragraph (`UILink` is the button-looking one)',
	/**
	 * `UITextLink`: `class` llega al enlace, `ui` a sus slots (`base`, `start`, `end` e `icon`), y `color` y
	 * `underline` son sus valores de base.
	 *
	 * @since 1.18.0
	 */
	defaults: ['color', 'underline'],
} satisfies ComponentInfo<UITextLinkProps>
