import type { ComponentInfo } from '../../info'
import type { UIConversationsProps } from './types'

export default {
	group: 'conversation',
	summary: 'Chat list: picture, name, time, last message, unread count, search',
	/** `UIConversations`, desde `2.0`. */
	defaults: [],
} satisfies ComponentInfo<UIConversationsProps>
