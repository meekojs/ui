/**
 * Moves a scroller as little as it takes for `element` to be in sight, and not at its very edge: what is around says that
 * there is more. Only the scroller: `scrollIntoView` would also move the page. With `instant` it does not slide, even if its
 * styles say so.
 */
export const keepInSight = (scroller: Element, element: Element, behavior: ScrollBehavior = 'auto', edge = 64) => {
	const place = element.getBoundingClientRect()
	const seen = scroller.getBoundingClientRect()
	const left = offset(place.left, place.right, seen.left, seen.right, edge)
	const top = offset(place.top, place.bottom, seen.top, seen.bottom, edge)
	if (left || top) scroller.scrollBy({ behavior, left, top })
}

const offset = (start: number, end: number, seenStart: number, seenEnd: number, edge: number) => {
	if (start < seenStart + edge) return start - seenStart - edge
	return Math.max(0, end - seenEnd + edge)
}
