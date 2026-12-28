import type { ReadonlySignal } from '@meekojs/meeko'

import { effect } from '@meekojs/meeko'

import type { PopoverPlace } from '../utils/placePopover'

import { isBeside, placePopover } from '../utils/placePopover'

/**
 * Puts a popover next to its button where the CSS cannot: Safari before 26 and Firefox before 147. In the others it does
 * nothing. popover.css takes the place from here, so what has its own, such as a calendar on a phone, keeps it.
 */
export const usePopoverPlace = (popover: ReadonlySignal<HTMLElement | null>, findAnchor: () => Element | null | undefined, place: () => Pick<PopoverPlace, 'align' | 'side'>) => {
	effect(() => {
		const element = popover.value
		if (!element || CSS.supports('position-area: end')) return
		let following: AbortController | undefined

		const follow = (anchor: Element) => {
			following?.abort()
			const controller = new AbortController()
			following = controller
			const preferred = place()
			// It stays on the side where it is while it fits there: scrolling, it would jump from one to the other.
			let current = preferred

			const update = () => {
				const box = anchor.getBoundingClientRect()
				const { clientHeight, clientWidth } = document.documentElement
				element.style.setProperty('--_anchor-width', `${box.width}px`)
				const next = placePopover(box, { height: element.offsetHeight, width: element.offsetWidth }, { height: clientHeight, width: clientWidth }, current)
				current = next
				const isMoved = isBeside(preferred.side) && !isBeside(next.side)
				// Below the option that opens it, a submenu is at least as wide, and is not lined up with its text.
				element.style.minWidth = isMoved ? 'var(--_anchor-width)' : ''
				element.style.marginBlockStart = isMoved ? '0' : ''
				element.style.setProperty('--_left', `${next.left}px`)
				element.style.setProperty('--_top', `${next.top}px`)
			}

			update()
			const options = { passive: true, signal: controller.signal }
			window.addEventListener('scroll', update, { ...options, capture: true })
			window.addEventListener('resize', update, options)
			// What it has inside can grow, such as a list that arrives.
			const observer = new ResizeObserver(update)
			observer.observe(element)
			observer.observe(anchor)
			controller.signal.addEventListener('abort', () => observer.disconnect())
		}

		const start = () => {
			const anchor = findAnchor()
			if (anchor && element.matches(':popover-open')) follow(anchor)
		}

		// It has no size until it is open, and `toggle` can come after it was painted: a frame is always before.
		const beforeToggle = (event: ToggleEvent) => {
			if (event.newState === 'open') requestAnimationFrame(start)
			else following?.abort()
		}

		// Its button can open it before the JavaScript loads.
		start()
		element.addEventListener('beforetoggle', beforeToggle)
		return () => {
			element.removeEventListener('beforetoggle', beforeToggle)
			following?.abort()
		}
	})
}
