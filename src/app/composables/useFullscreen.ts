import type { ReadonlySignal } from '@meekojs/meeko'

import { computed, onCleanup, signal } from '@meekojs/meeko'

import { findDeep } from '../utils/findDeep'
import { openLists } from '../utils/openLists'
import { useKeydown } from './useKeydown'
import { raiseToasts } from './useToast'
import { useTouchLock } from './useTouchLock'

/** What keeps working behind a part in full screen: what opens over it, and the notices. */
const LAYERS = 'dialog, [popover], .ui-toast-log'

/** One that is going out is already closed for the user. */
const openDialogs = () => findDeep<HTMLElement>(document, 'dialog:modal:not([data-leaving])')

/** Under a dialog or another part in full screen, which leave out all the rest, it could not be used. */
const isOutOfReach = (element: Element) => element.closest('[inert]') !== null || openDialogs().some((dialog) => !dialog.contains(element))

/** Whether Escape is for something over it: what is open inside it or was opened from it, and not what it is in. */
const hasOver = (element: Element) => element.querySelector('[data-fullscreen]') !== null || [...openLists(), ...openDialogs()].some((other) => !other.contains(element))

/**
 * The rest of the page takes neither the focus nor clicks, and a screen reader does not read it. What the part is in, and
 * what has a layer inside, cannot be `inert`: it only leaves the order of Tab, where a scroller would be. Gives the way back.
 */
const disableOutside = (element: Element) => {
	const undo: (() => void)[] = []
	const skip = (node: Element) => {
		const tabindex = node.getAttribute('tabindex')
		node.setAttribute('tabindex', '-1')
		undo.push(() => (tabindex === null ? node.removeAttribute('tabindex') : node.setAttribute('tabindex', tabindex)))
	}
	const disable = (node: Element) => {
		if (node.matches(LAYERS)) return
		// What has a layer inside stays, and the rest of it goes one by one.
		if (node.querySelector(LAYERS)) {
			skip(node)
			for (const child of node.children) disable(child)
		} else if (node instanceof HTMLElement && !node.inert) {
			node.inert = true
			undo.push(() => (node.inert = false))
		}
	}
	for (let node = element; node.parentElement && node !== document.body; node = node.parentElement) {
		for (const sibling of node.parentElement.children) if (sibling !== node) disable(sibling)
		if (node.parentElement !== document.body) skip(node.parentElement)
	}
	return () => {
		for (const back of undo) back()
	}
}

/** Out of its place, what it is in gets shorter and loses how far it had scrolled. Gives the way back. */
const keepScroll = (element: Element) => {
	const places: [Element, number, number][] = []
	for (let node = element.parentElement; node; node = node.parentElement) {
		if (node.scrollTop || node.scrollLeft) places.push([node, node.scrollLeft, node.scrollTop])
	}
	return () => {
		for (const [node, left, top] of places) node.scrollTo({ behavior: 'instant', left, top })
	}
}

/**
 * Calls `end` if it can no longer be seen without anybody leaving it: taken out of the page, or in a dialog or a popover
 * that closed on its own, as a form does on saving. Gives the way back.
 */
const watch = (element: Element, end: () => void) => {
	const observer = new MutationObserver(() => {
		if (!element.isConnected) end()
	})
	observer.observe(document.body, { childList: true, subtree: true })
	const holder = element.parentElement?.closest('dialog, [popover]')
	const closed = (event: Event) => {
		// A `toggle` is also of opening it.
		if ((event as Partial<ToggleEvent>).newState !== 'open') end()
	}
	holder?.addEventListener('close', closed)
	holder?.addEventListener('toggle', closed)
	return () => {
		observer.disconnect()
		holder?.removeEventListener('close', closed)
		holder?.removeEventListener('toggle', closed)
	}
}

/** The page behind stops. Said on the root, as Firefox does not look again at a `:root:has()` when what it looks for comes in. */
const markPage = () => document.documentElement.toggleAttribute('data-covered', document.querySelector('[data-fullscreen]') !== null)

/** Puts it over the whole page, where it is in it. Gives the way back. */
const cover = (element: HTMLElement, keydown: (event: KeyboardEvent) => void, leave: () => void) => {
	const opener = document.activeElement
	const restoreScroll = keepScroll(element)
	element.setAttribute('popover', 'manual')
	element.setAttribute('data-fullscreen', '')
	markPage()
	element.showPopover()
	const enableOutside = disableOutside(element)
	raiseToasts()

	const hadTabindex = element.hasAttribute('tabindex')
	// What had the focus is behind it now: it goes to the part itself, and from there Tab goes through what it has.
	if (!element.contains(document.activeElement)) {
		if (!hadTabindex) element.tabIndex = -1
		element.focus({ focusVisible: false, preventScroll: true })
	}

	// Added now, so it comes after what the app and what is inside do with the key, and before the dialog it may be in.
	window.addEventListener('keydown', keydown)
	const unwatch = watch(element, leave)

	return () => {
		unwatch()
		window.removeEventListener('keydown', keydown)
		const focused = document.activeElement
		// What was typed in keeps the focus, if what opened it is also inside.
		const returns = focused === document.body || (element.contains(focused) && !element.contains(opener))
		if (element.isConnected) element.hidePopover()
		element.removeAttribute('popover')
		element.removeAttribute('data-fullscreen')
		markPage()
		if (!hadTabindex) element.removeAttribute('tabindex')
		enableOutside()
		restoreScroll()
		if (returns && opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true })
	}
}

export interface Fullscreen {
	/** Puts the part in full screen. Nothing while a dialog or another part in full screen leaves it out. */
	enter: () => void
	isFull: ReadonlySignal<boolean>
	leave: () => void
	toggle: () => void
}

/**
 * A part of the page over all of it, such as an editor or a map, without moving it in the page, so it keeps its state:
 * `const full = useFullscreen(() => editor.value)`. Escape leaves it, after closing what is open over it. The rest of the
 * page neither scrolls nor takes the focus meanwhile, and dialogs, notices and tooltips go over it.
 */
export const useFullscreen = (element: () => Element | null | undefined): Fullscreen => {
	/** The one that is in full screen now. */
	const full = signal<HTMLElement | null>(null)

	let uncover: (() => void) | undefined

	const leave = () => {
		if (!uncover) return
		const back = uncover
		uncover = undefined
		full.value = null
		back()
	}

	const keydown = useKeydown([{ handler: leave, keys: (event) => event.key === 'Escape' && !event.repeat && full.value !== null && !hasOver(full.value) }])

	const enter = () => {
		const target = element()
		if (uncover || !(target instanceof HTMLElement) || isOutOfReach(target)) return
		uncover = cover(target, keydown, leave)
		full.value = target
	}

	useTouchLock(full)

	// On going to another page, the rest has to come back.
	onCleanup(leave)

	return { enter, isFull: computed(() => full.value !== null), leave, toggle: () => (uncover ? leave() : enter()) }
}
