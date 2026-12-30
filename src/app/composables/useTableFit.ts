import { onMounted, signal } from '@meekojs/meeko'

import { pinnedSides, reachOf } from '../utils/pinnedSides'

interface TableFit {
	/** All of it is seen, so nothing scrolls here: its headers stay in sight in the page, or in the box that it is in. */
	readonly fits?: 'box' | 'page' | undefined
	/** Whether there is something to scroll. */
	readonly isScrollable: boolean
	readonly pinned: { readonly end: boolean; readonly start: boolean }
	/** In pixels: what each side covers, how far what covers a row goes, and what a scrollbar takes. */
	readonly sizes?: { readonly bar: number; readonly end: number; readonly reach: number; readonly start: number }
}

const isInPage = (element: Element) => {
	for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
		if (/auto|scroll|hidden/.test(getComputedStyle(parent).overflowY)) return false
	}
	return true
}

/**
 * How a table fits in the box where it scrolls, which the CSS cannot know. Until it is measured, it is as if it scrolled and
 * had room for what stays at its end: at its start nothing is seen to stay until it scrolls.
 */
export const useTableFit = (box: () => HTMLElement | null) => {
	const fit = signal<TableFit>({ isScrollable: true, pinned: { end: true, start: false } })

	const measure = () => {
		const element = box()
		const table = element?.querySelector('table')
		// Out of sight, as in a closed dialog, there is nothing to measure.
		if (!element || !table || element.clientWidth === 0) return
		const cells = [...(table.tHead?.rows[0]?.cells ?? [])]
		const widths = cells.map((cell) => cell.getBoundingClientRect().width)
		const place = cells.findIndex((cell) => 'rowHeader' in cell.dataset)
		const start = widths[place] ?? 0
		const end = 'rowEnd' in (cells.at(-1)?.dataset ?? {}) ? widths.at(-1)! : 0
		const view = element.clientWidth
		// Its sizes have decimals, and those of what scrolls have not.
		const isWide = table.offsetWidth > view + 1
		const isTall = element.scrollHeight > element.clientHeight + 1
		fit.value = {
			fits: isWide || isTall ? undefined : isInPage(element) ? 'page' : 'box',
			isScrollable: isWide || isTall,
			pinned: isWide ? pinnedSides(view, start, end) : { end: true, start: false },
			sizes: { bar: element.offsetWidth - view, end, reach: reachOf(view, widths, place), start },
		}
	}

	onMounted(() => {
		const element = box()
		const table = element?.querySelector('table')
		if (!element || !table) return
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		observer.observe(table)
		return () => observer.disconnect()
	})

	return fit
}
