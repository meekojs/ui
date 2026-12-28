import type { UILinkItem } from '../types/ui'
const pathOf = (address: string) => address.split(/[?#]/)[0]!.replace(/(?<=.)\/$/, '')

/** As `isActive` of `useRoute`, for an address: it is this page, one that this page is under, or neither. */
export const markOfAddress = (address: string, path: string) => {
	const [target, here] = [pathOf(address), pathOf(path)]
	if (target === here) return 'page'
	return target && `${here}/`.startsWith(`${target}/`) ? 'true' : undefined
}

/** What tells a link from the others. */
export const keyOfLink = (link: UILinkItem) => link.to ?? link.href

/** The one of this page or, without one, the closest one that it is under: that of the orders, in an order. */
export const closestLink = (links: readonly UILinkItem[], isHere: (link: UILinkItem) => unknown) => links.filter(isHere).sort((first, second) => pathOf(keyOfLink(second)).length - pathOf(keyOfLink(first)).length)[0]

/** Goes to an address as if its link was pressed: a page of the app opens without loading everything again. */
export const openAddress = (address: string) => {
	const link = document.createElement('a')
	link.href = address
	document.body.append(link)
	link.click()
	link.remove()
}
