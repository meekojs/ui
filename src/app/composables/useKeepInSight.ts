import type { ReadonlySignal } from '@meekojs/meeko'

import { effect, onMounted } from '@meekojs/meeko'

import { keepInSight } from '../utils/keepInSight'

/**
 * Keeps in sight the chosen one of a row that scrolls, by its place in it. It slides when another one is chosen, and is
 * already there when the row shows up or changes its size: on loading, on turning a phone or on opening what it is in.
 */
export const useKeepInSight = (row: ReadonlySignal<HTMLElement | null>, chosen: () => number) => {
	onMounted(() => {
		const element = row.value
		if (!element) return
		const show = (index: number, behavior?: ScrollBehavior) => {
			const item = element.children[index]
			if (item) keepInSight(element, item, behavior)
		}
		// It also runs once on observing, before the first paint with JavaScript.
		const observer = new ResizeObserver(() => show(chosen(), 'instant'))
		observer.observe(element)
		let last = chosen()
		const stop = effect(() => {
			const index = chosen()
			if (index !== last) show(index)
			last = index
		})
		return () => {
			observer.disconnect()
			stop()
		}
	})
}
