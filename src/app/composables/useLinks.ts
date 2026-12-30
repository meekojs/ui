import { useRoute } from '@meekojs/meeko/framework'

import type { UILinkItem } from '../types/ui'

import { closestLink, exactly, markOfAddress } from '../utils/links'
/** Which of the links of a menu is that of this page. */
export const useLinks = () => {
	const route = useRoute()
	/** It is this page, one that this page is under, or neither. */
	const markOf = (link: UILinkItem) => exactly(link, link.to === undefined ? markOfAddress(link.href, route.url.value) : route.isActive(link.to, { prefix: true }) || undefined)
	return { closest: (links: readonly UILinkItem[]) => closestLink(links, markOf), markOf }
}
