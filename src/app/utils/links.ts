import type { UILinkItem, UINavSubmenu } from '../types/ui'
const pathOf = (address: string) => address.split(/[?#]/)[0]!.replace(/(?<=.)\/$/, '')

/** The `id` that an address goes to. One that is badly written is taken as it is: a visitor can come with any. */
export const anchorOf = (address: string) => {
	const anchor = /#(.*)/.exec(address)?.[1] ?? ''
	try {
		return decodeURIComponent(anchor)
	} catch {
		return anchor
	}
}

const searchOf = (address: string) => new URLSearchParams(/\?([^#]*)/.exec(address)?.[1])

/** As `isActive` of `useRoute`, for an address: it is this page, one that this page is under, or neither. With a search, such as a filter, it is only the page that has it. With an anchor it is a part of a page, and nobody knows if it is the one in sight. */
export const markOfAddress = (address: string, url: string) => {
	if (anchorOf(address)) return
	const [target, here] = [pathOf(address), pathOf(url)]
	const current = searchOf(url)
	if (target === here) return [...searchOf(address)].every(([name, value]) => current.getAll(name).includes(value)) ? 'page' : undefined
	return target && `${here}/`.startsWith(`${target}/`) ? 'true' : undefined
}

/** The same for the route `id` of the page, which does not change with its language as its path does. */
export const markOfRoute = (to: string, route: string) => {
	if (route === to) return 'page'
	return route.startsWith(`${to}/`) ? 'true' : undefined
}

/** What tells a link from the others. */
export const keyOfLink = (link: UILinkItem) => link.to ?? link.href

/** The mark of a link: one with `exact` has it only in its own page, and so does that of the `home` page, which has all of them under it. */
export const exactly = <Mark>(link: UILinkItem, mark: Mark, home?: string) => ((link.exact || keyOfLink(link) === home) && mark !== 'page' ? undefined : mark)

export const isSubmenu = (item: UILinkItem | UINavSubmenu<UILinkItem>): item is UINavSubmenu<UILinkItem> => 'children' in item

/** All the links of a menu, also those in a submenu. */
export const linksOf = (items: readonly (UILinkItem | UINavSubmenu<UILinkItem>)[]) => items.flatMap((item) => (isSubmenu(item) ? item.children : [item]))

/** How many are waiting in all of them. */
export const countOf = (links: readonly UILinkItem[]) => links.reduce((sum, { count = 0 }) => sum + count, 0)

/** How far from the start a path goes: of those that have a page, the one that goes further is the closest. */
const depthOf = (path: string) => path.split('/').filter(Boolean).length

/** How far the route of `match` that has the page goes, or -1 without one. Each one also has those under it, unless the link is `exact`. */
const matchDepth = ({ exact, match = [] }: UILinkItem, route: string) => Math.max(-1, ...[match].flat().map((id) => (route === id || (!exact && route.startsWith(`${id}/`)) ? depthOf(id) : -1)))

/**
 * The one of this page or, without one, the closest one: one that it is under, as that of the orders in an order, or one
 * with its route in `match`, which wins over the former at the same distance. `route` is the ID of that of the page. With a
 * filter in the address, the one that has it and not that of all of them.
 */
export const closestLink = (links: readonly UILinkItem[], isHere: (link: UILinkItem) => unknown, route = '') =>
	links
		.map((link) => {
			const mark = isHere(link)
			const matched = matchDepth(link, route)
			return { depth: Math.max(matched, mark ? depthOf(pathOf(keyOfLink(link))) : -1), isMatched: matched >= 0, isPage: mark === 'page', link, search: searchOf(keyOfLink(link)).size }
		})
		.filter(({ depth }) => depth >= 0)
		.sort((first, second) => Number(second.isPage) - Number(first.isPage) || second.depth - first.depth || Number(second.isMatched) - Number(first.isMatched) || second.search - first.search)[0]?.link

/** Goes to an address as if its link was pressed: a page of the app opens without loading everything again. */
export const openAddress = (address: string) => {
	const link = document.createElement('a')
	link.href = address
	document.body.append(link)
	link.click()
	link.remove()
}
