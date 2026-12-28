import { onCleanup } from '@meekojs/meeko'
/** How long it has to be pressed to start repeating, and how often it does. */
const DELAY = 400
const PACE = 75

/** Repeats what a button does while it is pressed. A short press is only its click, which `isClick` tells from the one that ends a long one. */
export const useHold = (run: (button: HTMLButtonElement) => void) => {
	let timer: ReturnType<typeof setTimeout> | undefined

	let hasRepeated = false

	const stop = () => clearTimeout(timer)

	const press = (event: PointerEvent) => {
		const button = (event.target as Element).closest('button')
		if (!button || event.button !== 0) return
		// Another finger, before the first one is lifted.
		stop()
		hasRepeated = false
		const repeat = () => {
			hasRepeated = true
			run(button)
			timer = setTimeout(repeat, PACE)
		}
		timer = setTimeout(repeat, DELAY)
		// A finger that scrolls, or that is lifted somewhere else, also ends it.
		for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, stop, { once: true })
	}

	onCleanup(stop)

	return { isClick: () => !hasRepeated, press }
}
