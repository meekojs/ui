import type { ReadonlySignal } from '@meekojs/meeko'

import { effect } from '@meekojs/meeko'

/** How much a finger asks to scroll on each axis: positive goes to the end. */
interface Scroll {
	x: number
	y: number
}

/** What a rounded size can hide at the end. */
const ROUNDING = 1

const hasRoom = (delta: number, position: number, shown: number, total: number) => (delta > 0 ? position + shown < total - ROUNDING : delta < 0 && position > 0)

/**
 * Whether it has something to scroll, even if it is at its end: there, `overscroll-behavior` stops it. The first movement
 * decides for the whole touch, and a finger often starts still or a bit to a side, so its direction is not enough to block
 * a list. What only scrolls sideways does need it, or the rest would go on with the page.
 */
const canScroll = (element: Element, { x, y }: Scroll) => {
	const { overflowX, overflowY } = getComputedStyle(element)
	const isScroller = (overflow: string) => overflow === 'auto' || overflow === 'scroll'
	if (isScroller(overflowY) && element.scrollHeight > element.clientHeight + ROUNDING) return true
	return Math.abs(x) >= Math.abs(y) && isScroller(overflowX) && element.scrollWidth > element.clientWidth + ROUNDING
}

/** What opens the keyboard of a phone. */
const EDITABLE = 'input, textarea, [contenteditable]'

/**
 * With the keyboard open or the page zoomed in, moving what is seen is the only way to reach the rest of the surface. The
 * size alone does not tell: Safari on iOS 26 can say that less is seen than there is, with no keyboard.
 */
const canPan = ({ x, y }: Scroll) => {
	const view = window.visualViewport
	if (!view || (view.scale <= 1 && !document.activeElement?.matches(EDITABLE))) return false
	const { clientHeight, clientWidth } = document.documentElement
	return Math.abs(y) >= Math.abs(x) ? hasRoom(y, view.offsetTop, view.height, clientHeight) : hasRoom(x, view.offsetLeft, view.width, clientWidth)
}

/** A finger that moves the ends of a selection, or a slider, is not scrolling. */
const isDragging = (target: Element) => {
	if (target.matches('input[type="range"]')) return true
	if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return (target.selectionStart ?? 0) < (target.selectionEnd ?? 0)
	const selection = getSelection()
	return Boolean(selection && !selection.isCollapsed && selection.containsNode(target, true))
}

/**
 * A finger over a surface does not scroll the page behind: only what is inside it, if it can scroll. The wheel already
 * stops with `overscroll-behavior`, but Safari ignores it in what does not scroll, and also ignores the `overflow: hidden`
 * of the page while its bars are collapsed.
 */
export const useTouchLock = (surface: ReadonlySignal<HTMLElement | null>, isLocked: () => boolean = () => true) => {
	effect(() => {
		const element = surface.value
		if (!element || !isLocked()) return
		let last: Touch | undefined

		const start = (event: TouchEvent) => {
			last = event.touches[0]
		}

		const move = (event: TouchEvent) => {
			const touch = event.touches[0]
			// Two fingers zoom.
			if (!last || !touch || event.touches.length > 1 || !event.cancelable) return
			const scroll = { x: last.screenX - touch.screenX, y: last.screenY - touch.screenY }
			last = touch
			const target = event.target as Element
			if (isDragging(target) || canPan(scroll)) return
			for (let inner: Element | null = target; inner && element.contains(inner); inner = inner.parentElement) if (canScroll(inner, scroll)) return
			event.preventDefault()
		}

		element.addEventListener('touchstart', start, { passive: true })
		// The template cannot say that it is not passive, and without it the browser would not wait for the answer.
		element.addEventListener('touchmove', move, { passive: false })
		return () => {
			element.removeEventListener('touchstart', start)
			element.removeEventListener('touchmove', move)
		}
	})
}
