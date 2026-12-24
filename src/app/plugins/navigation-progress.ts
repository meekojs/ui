import { definePlugin } from '@meekojs/meeko/framework'

import { documentNavigationProgress } from '../lib/navigation/navigation-progress'

export default definePlugin((app) => {
	if (app.side !== 'client') return
	const observer = documentNavigationProgress()
	if (observer) app.observeLoads(observer)
})
