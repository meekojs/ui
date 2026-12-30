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

/** The mark of a link: one with `exact` has it only in its own page. */
export const exactly = <Mark>(link: UILinkItem, mark: Mark) => (link.exact && mark !== 'page' ? undefined : mark)

/** What tells a link from the others. */
export const keyOfLink = (link: UILinkItem) => link.to ?? link.href

export const isSubmenu = (item: UILinkItem | UINavSubmenu<UILinkItem>): item is UINavSubmenu<UILinkItem> => 'children' in item

/** All the links of a menu, also those in a submenu. */
export const linksOf = (items: readonly (UILinkItem | UINavSubmenu<UILinkItem>)[]) => items.flatMap((item) => (isSubmenu(item) ? item.children : [item]))

/** The longest path first and, for the same page, the one with more of its search. */
const byDetail = (first: string, second: string) => pathOf(second).length - pathOf(first).length || searchOf(second).size - searchOf(first).size

/**
 * The one of this page or, without one, the closest one that it is under: that of the orders, in an order. With a filter
 * in the address, the one that has it and not that of all of them.
 */
export const closestLink = (links: readonly UILinkItem[], isHere: (link: UILinkItem) => unknown) => links.filter(isHere).sort((first, second) => byDetail(keyOfLink(first), keyOfLink(second)))[0]

/** Goes to an address as if its link was pressed: a page of the app opens without loading everything again. */
export const openAddress = (address: string) => {
	const link = document.createElement('a')
	link.href = address
	document.body.append(link)
	link.click()
	link.remove()
}
