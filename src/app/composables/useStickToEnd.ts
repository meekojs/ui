import type { Signal } from '@meekojs/meeko'

import { computed, effect, onMounted, signal, untrack } from '@meekojs/meeko'

import { countChatArrivals, firstChatRowBelow } from '../utils/chat'

/** From the end, the pixels that still count as being at it. */
const AT_END = 8

/**
 * A box with `flex-direction: column-reverse` and a single child. The browser then shows its end from the first paint,
 * without JavaScript, stays there while it grows, and does not move when something comes at its start. What it does not do
 * is keep in place what is being read while something grows at the end: that is done here, the same in every browser, so
 * the box has `overflow-anchor: none`. Each row says its key in `data-key`, and can mark in `data-anchor` what stays.
 *
 * `atEnd` says whether it is at its end, and writing `true` in it takes it there.
 */
export const useStickToEnd = (box: () => Element | null, keys: () => readonly string[], atEnd: Signal<boolean>) => {
	/** The rows there were when the end was left. */
	const seen = signal<readonly string[]>([])

	const arrived = computed(() => (atEnd.value ? 0 : (countChatArrivals(seen.value, keys()) ?? 0)))

	/** What is at the top of what is being read, and how far from the top of the box. */
	let anchor: undefined | { element: Element; top: number }

	let height = 0

	const topIn = (element: Element, of: Element) => of.getBoundingClientRect().top - element.getBoundingClientRect().top

	const record = () => {
		const element = box()
		if (!element) return
		const rows = element.querySelectorAll('[data-key]')
		const row = rows[firstChatRowBelow(rows.length, (place) => rows[place]!.getBoundingClientRect().bottom, element.getBoundingClientRect().top)]
		const target = row?.querySelector('[data-anchor]') ?? row
		anchor = target && { element: target, top: topIn(element, target) }
		height = element.scrollHeight
	}

	const scrolled = () => {
		const element = box()
		if (!element) return
		const isAtEnd = -element.scrollTop <= AT_END
		if (!isAtEnd && atEnd.value) seen.value = keys()
		atEnd.value = isAtEnd
		// If it has just grown, what was being read is still to be put back.
		if (element.scrollHeight === height) record()
	}

	/** Something changed its size. */
	const settle = () => {
		const element = box()
		// Out of sight, as in a closed drawer, there is nothing to measure: what was being read is kept for later.
		if (!element || element.clientHeight === 0) return
		if (atEnd.value) element.scrollTop = 0
		else if (anchor?.element.isConnected) element.scrollTop += topIn(element, anchor.element) - anchor.top
		record()
	}

	// Another conversation took its place: it starts at its end.
	effect(() => {
		const next = keys()
		untrack(() => {
			if (!atEnd.value && countChatArrivals(seen.value, next) === undefined) atEnd.value = true
		})
	})

	// Somebody else asks to go there.
	effect(() => {
		const element = box()
		if (element && atEnd.value && -element.scrollTop > AT_END) element.scrollTop = 0
	})

	onMounted(() => {
		const element = box()
		const content = element?.firstElementChild
		if (!element || !content) return
		// It may have been scrolled before the JavaScript was there.
		scrolled()
		record()
		element.addEventListener('scroll', scrolled, { passive: true })
		const observer = new ResizeObserver(settle)
		observer.observe(element)
		observer.observe(content)
		return () => {
			element.removeEventListener('scroll', scrolled)
			observer.disconnect()
		}
	})

	return { arrived }
}
