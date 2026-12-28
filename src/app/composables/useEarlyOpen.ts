import type { ReadonlySignal } from '@meekojs/meeko'

import { onMounted } from '@meekojs/meeko'

/** Those that a component already has. In a change of page the last one is still there, and the next one can have its id. */
const owned = new WeakSet<Element>()

/**
 * Whether a <details> is open from the start. It can be opened or closed before the JavaScript is there, and hydration
 * fails, with the whole page, on an attribute that is not the expected one: it goes on from how the element is.
 */
export const useEarlyOpen = (id: string, element: ReadonlySignal<Element | null>, open: boolean) => {
	const early = typeof document === 'undefined' ? null : document.getElementById(id)

	onMounted(() => {
		if (element.value) owned.add(element.value)
	})

	return early && !owned.has(early) ? early.hasAttribute('open') : open
}
