import type { ReadonlySignal } from '@meekojs/meeko'

import { effect } from '@meekojs/meeko'

import { keepInSight } from '../utils/keepInSight'
import { opensKeyboard } from '../utils/opensKeyboard'

/** Less than this is not a keyboard: a bar of the browser, or what Safari on iOS 26 can say that is missing without one. */
const KEYBOARD = 100

/** With less than this in sight, the title and the footer would leave no room to write in: the whole card scrolls. */
const SHORT = 240

/** What is around a field that is brought into sight: its ring. */
const EDGE = 8

/**
 * The keyboard of a phone covers the page without making it shorter for CSS, so a dialog would be half under it. While it
 * is there, the dialog is marked with `data-keyboard` and told which part of the page is still seen. Android with
 * `interactive-widget=resizes-content` already makes the page shorter, and nothing is done.
 */
export const useKeyboardArea = (surface: ReadonlySignal<HTMLDialogElement | null>, isShown: () => boolean) => {
	effect(() => {
		const element = surface.value
		if (!element || !isShown()) return
		const view = window.visualViewport
		if (!view) return
		let height: number | undefined

		const clear = () => {
			height = undefined
			delete element.dataset.keyboard
			element.style.removeProperty('--_visible-top')
			element.style.removeProperty('--_visible-height')
		}

		// The browser brought the field into sight for the card that it had before.
		const reveal = () => {
			const field = document.activeElement
			if (!field || !element.contains(field)) return
			const scroller = field.closest(element.dataset.keyboard === 'short' ? '.ui-card[data-scroll]' : '.ui-card[data-scroll] > .ui-card-body')
			if (scroller) keepInSight(scroller, field, 'instant', EDGE)
		}

		const update = () => {
			// On its way out it stays where it is, although the keyboard goes before it.
			if (element.dataset.leaving !== undefined) return
			const field = document.activeElement
			// The size alone does not tell, and a zoomed page also shows less of itself.
			const isCovered = field && opensKeyboard(field) && Math.abs(view.scale - 1) < 0.01 && document.documentElement.clientHeight - view.height > KEYBOARD
			if (!isCovered) return clear()
			element.dataset.keyboard = view.height < SHORT ? 'short' : ''
			element.style.setProperty('--_visible-top', `${view.offsetTop}px`)
			element.style.setProperty('--_visible-height', `${view.height}px`)
			// Not when what is seen only moves: a finger may be going through the card.
			if (height === view.height) return
			height = view.height
			reveal()
		}

		update()
		view.addEventListener('resize', update)
		view.addEventListener('scroll', update)
		return () => {
			view.removeEventListener('resize', update)
			view.removeEventListener('scroll', update)
			clear()
		}
	})
}
