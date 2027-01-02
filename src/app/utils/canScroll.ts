import type { FlowPoint } from './flow'

import { hasRoom } from './scroll'

const scrolls = (overflow: string) => /auto|scroll/.test(overflow)

/** Whether an element has more to show that way, as the wheel counts it. Right to left, its places across are negative. */
export const canScroll = (element: Element, { x, y }: FlowPoint) => {
	const { direction, overflowX, overflowY } = getComputedStyle(element)
	const { clientHeight, clientWidth, scrollHeight, scrollLeft, scrollTop, scrollWidth } = element
	const left = direction === 'rtl' ? scrollLeft + scrollWidth - clientWidth : scrollLeft
	return (scrolls(overflowY) && hasRoom(y, scrollTop, clientHeight, scrollHeight)) || (scrolls(overflowX) && hasRoom(x, left, clientWidth, scrollWidth))
}
