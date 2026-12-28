import type { ReadonlySignal } from '@meekojs/meeko'

/**
 * Moves the focus among the options of a list: a menu, a select, some tabs. `option` is the selector of those that can
 * be chosen, and `onMove` runs with the one that takes the focus.
 */
export const useMoveFocus = (list: ReadonlySignal<HTMLElement | null>, option: string, onMove?: (item: HTMLElement) => void) => {
	/** A list inside this one has its own options. */
	const isOwn = (element: Element) => element.closest(`[role="${list.value?.getAttribute('role')}"]`) === list.value

	const move = (find: (items: HTMLElement[], index: number) => HTMLElement | undefined) => {
		const items = [...(list.value?.querySelectorAll<HTMLElement>(option) ?? [])].filter(isOwn)
		const item = find(items, items.indexOf(document.activeElement as HTMLElement))
		if (!item) return
		item.focus({ focusVisible: true })
		onMove?.(item)
	}

	return {
		isOwn,
		move,
		toFirst: () => move((items) => items[0]),
		toLast: () => move((items) => items.at(-1)),
		toNext: () => move((items, index) => items[(index + 1) % items.length]),
		toPrevious: () => move((items, index) => items.at(Math.max(index, 0) - 1)),
	}
}
