import { onMounted } from '@meekojs/meeko'
/**
 * Keeps the focus in a list when the button that had it goes away, with its row or because the row no longer has it. It
 * goes on to the last button of the row that is now in its place, and to what the list was in when no row is left. For the
 * `focusin` of the list, whose children are its rows.
 */
export const useRowFocus = () => {
	/** The button that has the focus, and the place of its row. */
	let focused: undefined | { box: HTMLElement; button: Element; list: Element; place: number }

	let observer: MutationObserver | undefined

	/** In a dialog that has just closed, the browser takes a frame to take it away. */
	const isLost = () => document.activeElement === document.body || document.activeElement?.checkVisibility() === false

	const restore = () => {
		if (!focused || focused.button.isConnected || !focused.box.isConnected || !isLost()) return
		const { box, list, place } = focused
		focused = undefined
		const rows = list.isConnected ? list.children : []
		// Not those of a closed menu, which do not take it.
		const buttons = [...(rows[Math.min(place, rows.length - 1)]?.querySelectorAll<HTMLElement>('a[href], button:enabled') ?? [])]
		const next = buttons.filter((button) => button.checkVisibility({ visibilityProperty: true })).at(-1)
		if (next) return next.focus()
		box.tabIndex = -1
		box.focus({ preventScroll: true })
	}

	// It was left by pressing somewhere else, and not because the button went away or its question came out: from then on
	// there is nothing to keep. After the change that made it, to know which one it was.
	const forget = () =>
		queueMicrotask(() => {
			if (focused?.button.matches(':is(a, button:enabled)') && focused.button.isConnected && document.hasFocus() && isLost() && !document.querySelector('dialog:modal')) focused = undefined
		})

	onMounted(() => {
		document.addEventListener('focusout', forget)
		// A dialog that asked first gives the focus back to the button once it closes, and it may be gone by then.
		document.addEventListener('close', restore, true)
		return () => {
			document.removeEventListener('focusout', forget)
			document.removeEventListener('close', restore, true)
			observer?.disconnect()
		}
	})

	return (event: FocusEvent) => {
		const list = event.currentTarget as HTMLElement
		const button = event.target as Element
		const box = list.parentElement
		if (!box) return
		if (focused?.box !== box) {
			observer?.disconnect()
			observer = new MutationObserver(restore)
			observer.observe(box, { childList: true, subtree: true })
		}
		focused = { box, button, list, place: [...list.children].findIndex((row) => row.contains(button)) }
	}
}
