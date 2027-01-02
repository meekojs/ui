import { useRoute } from '@meekojs/meeko/framework'

import type { UILinkItem } from '../types/ui'

import { closestLink, exactly, markOfAddress, markOfRoute } from '../utils/links'
/** Which of the links of a menu is that of this page. */
export const useLinks = () => {
	const route = useRoute()

	const markOfPage = (to: NonNullable<UILinkItem['to']>) => {
		if (route.isActive(to)) return 'page'
		// By the route too: in another language, the path is not the one of `to`.
		return markOfRoute(to, route.id.value ?? '') ?? (route.isActive(to, { prefix: true }) ? 'true' : undefined)
	}

	/** It is this page, one that this page is under, or neither, without counting its `match`. With `home`, the link to it is only its own. */
	const markOf = (link: UILinkItem, home?: string) => exactly(link, link.to === undefined ? markOfAddress(link.href, route.url.value) : markOfPage(link.to), home)

	return {
		/** The one that is marked. `home` is that of the site, if it has one. */
		closest: (links: readonly UILinkItem[], home?: string) => closestLink(links, (link) => markOf(link, home), route.id.value ?? ''),
		markOf,
	}
}
