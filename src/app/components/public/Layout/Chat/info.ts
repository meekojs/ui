import type { ComponentInfo } from '../../../info'
import type { UILayoutChatProps } from './types'

export default {
	group: 'structure',
	summary: 'Chat app shell: `sidebar` (nav, accounts, user), list of conversations, top bar, messages, composer; one pane on phones (`model:detail`)',
	/** `UILayoutChat`, desde `1.16`. */
	defaults: [],
} satisfies ComponentInfo<UILayoutChatProps>
