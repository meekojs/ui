/** At least one row: with none, there would be no end of pages. */
export const toPageSize = (pageSize: number) => Math.min(Math.max(1, Math.trunc(pageSize) || 1), Number.MAX_SAFE_INTEGER)

/** How many pages a list takes. */
export const countPages = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / toPageSize(pageSize)))

/** One that exists: the list can get shorter, and a page of the URL can say anything. */
export const clampPage = (page: number, count: number) => (Number.isFinite(page) ? Math.min(Math.max(1, Math.trunc(page)), count) : 1)

/** How many there are with gaps: the first, a gap, the current one with one at each side, a gap and the last. */
const MOST = 7

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)

/**
 * The pages to choose from, with `null` where some are left out. From some length on there are always the same number of
 * them, so the buttons do not move from under the pointer, and a gap never stands for a single page.
 */
export const pageItems = (page: number, count: number): (null | number)[] => {
	if (count <= MOST) return range(1, count)
	if (page <= 4) return [...range(1, 5), null, count]
	if (page >= count - 3) return [1, null, ...range(count - 4, count)]
	return [1, null, ...range(page - 1, page + 1), null, count]
}
