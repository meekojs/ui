/** What moves when an element is scrolled up or down: the closest one around it that does, or the page. */
export const findScroller = (element: Element) => {
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent
	}
	return document.documentElement
}
