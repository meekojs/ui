import { definePlugin } from '@meekojs/meeko/framework'

import { installToastPlugin } from '../lib/overlay/useToast'

export default definePlugin((app) => installToastPlugin(app))
