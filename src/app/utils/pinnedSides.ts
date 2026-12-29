/** What has to be left between the columns that stay, in pixels, to read the others: about the width of a short one. */
const LEFT_FOR_OTHERS = 96

const sum = (sizes: readonly number[]) => sizes.reduce((total, size) => total + size, 0)

/**
 * Which sides of a table stay in sight while the others scroll, by the widths of its box and of what would stay. The name of
 * the row goes first: without it, nobody knows whose the other cells are.
 */
export const pinnedSides = (view: number, start: number, end: number) => {
	const isStartPinned = start > 0 && view - start >= LEFT_FOR_OTHERS
	return { end: end > 0 && view - end - (isStartPinned ? start : 0) >= LEFT_FOR_OTHERS, start: isStartPinned }
}

/**
 * How far from the start of a column that stays its row can be seen, wherever it is scrolled to. No more than what is left of
 * the table: the rest would make it wider.
 */
export const reachOf = (view: number, widths: readonly number[], place: number) => Math.min(view, sum(widths.slice(Math.max(place, 0))))
