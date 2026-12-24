import type { ComponentInfo } from '../../../info'
import type { UIAttachmentGroupProps } from './types'

export default {
	group: 'conversation',
	summary: 'List of attachments',
	/**
	 * `UIAttachmentGroup`: `class` llega al `<ul>`, y `layout` (`list`, `grid` o `scroll`) es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['layout'],
} satisfies ComponentInfo<UIAttachmentGroupProps>
