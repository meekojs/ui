import { definePlugin } from '@meekojs/meeko/framework'

import type { UIMessagesConfig } from '../types/messages'

import { uiMessagesKey } from '../messages/resolve'

export default definePlugin<UIMessagesConfig>((app, config) => {
	app.provide(uiMessagesKey, config)
})
