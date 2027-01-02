import type { FlowPoint } from './flow'

/** Where it is, what is seen of it and all that there is. */
interface Scrolled {
	all: number
	at: number
	seen: number
	style: string
}

const hasMore = ({ all, at, seen, style }: Scrolled, by: number) => /auto|scroll/.test(style) && (by < 0 ? at > 0 : by > 0 && at + seen < all - 1)

/** Whether an element has more to show that way, as the wheel counts it. Right to left, its places across are negative. */
export const canScroll = (element: Element, { x, y }: FlowPoint) => {
	const { direction, overflowX, overflowY } = getComputedStyle(element)
	const { clientHeight, clientWidth, scrollHeight, scrollLeft, scrollTop, scrollWidth } = element
	const left = direction === 'rtl' ? scrollLeft + scrollWidth - clientWidth : scrollLeft
	return hasMore({ all: scrollHeight, at: scrollTop, seen: clientHeight, style: overflowY }, y) || hasMore({ all: scrollWidth, at: left, seen: clientWidth, style: overflowX }, x)
}
