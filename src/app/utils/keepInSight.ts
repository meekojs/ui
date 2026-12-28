/** Moves a scroller as little as it takes for `element` to be in sight, and not at its very edge: what is around says that there is more. Only the scroller: `scrollIntoView` would also move the page. */
export const keepInSight = (scroller: Element, element: Element, edge = 64) => {
	const place = element.getBoundingClientRect()
	const seen = scroller.getBoundingClientRect()
	if (place.top < seen.top + edge) scroller.scrollTop += place.top - seen.top - edge
	else if (place.bottom > seen.bottom - edge) scroller.scrollTop += place.bottom - seen.bottom + edge
}
