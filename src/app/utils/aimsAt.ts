interface Point {
	x: number
	y: number
}

/** How far behind the pointer the triangle starts: a steep path to the menu would leave it otherwise. */
const MARGIN = 8

/**
 * Whether the pointer goes from an option to the menu it opened: it is inside the triangle that joins where it left the
 * option with the two near corners of the menu. On its way it can cross other options. The menu is at its side or, where
 * there is no room, above or below.
 */
export const aimsAt = (menu: Pick<DOMRect, 'bottom' | 'left' | 'right' | 'top'>, from: Point, to: Point) => {
	const isBeside = from.x < menu.left || from.x > menu.right
	const [start, end, low, high] = isBeside ? [menu.left, menu.right, menu.top, menu.bottom] : [menu.top, menu.bottom, menu.left, menu.right]
	const [fromMain, fromCross, toMain, toCross] = isBeside ? [from.x, from.y, to.x, to.y] : [from.y, from.x, to.y, to.x]
	const isAfter = (start + end) / 2 > fromMain
	const near = isAfter ? start : end
	const origin = fromMain + (isAfter ? -MARGIN : MARGIN)
	const progress = (toMain - origin) / (near - origin)
	if (progress <= 0 || progress > 1) return false
	return toCross >= fromCross + (low - fromCross) * progress && toCross <= fromCross + (high - fromCross) * progress
}
