import type { ComponentInfo } from '../../info'
import type { UIAttachmentProps } from './types'

export default {
	group: 'conversation',
	summary: 'File or image with upload state',
	/**
	 * `UIAttachment`: `class` llega a la raíz, y `orientation` (`row` o `card`) y `size` (`sm` o `md`) son sus valores de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['orientation', 'size'],
} satisfies ComponentInfo<UIAttachmentProps>
