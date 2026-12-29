import { onMounted } from '@meekojs/meeko'

/** A tap may give no mouse events: this long after the finger is up, what was waiting runs all the same. */
const NO_CLICK_WAIT = 500

/** What waits for the press that is under way to end. */
const waiting: (() => void)[] = []
/** It takes away the listeners of that press, so it is only there during one. */
let press: AbortController | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let fields = 0

const release = () => {
	clearTimeout(timer)
	press?.abort()
	press = undefined
	for (const task of waiting.splice(0)) task()
}

const releaseIn = (delay: number) => {
	clearTimeout(timer)
	timer = setTimeout(release, delay)
}

const hold = () => {
	// The one before may not have ended yet: what waited for it now waits for this one.
	clearTimeout(timer)
	if (press) return
	press = new AbortController()
	const { signal } = press
	const options = { capture: true, signal }
	// In capture, a click already has its target: what appears now cannot take it away, and it is there before anyone hears
	// of the click.
	addEventListener('click', release, options)
	addEventListener('contextmenu', release, options)
	addEventListener('keydown', release, options)
	// The click comes right after, in the same task.
	addEventListener('mouseup', () => releaseIn(0), options)
	// On a touch screen the mouse events, and the focus that leaves with them, come after the finger is up.
	addEventListener('pointerup', ({ isPrimary }) => isPrimary && releaseIn(NO_CLICK_WAIT), options)
	// What was pressed is being scrolled or dragged: there will be no click.
	addEventListener('pointercancel', () => releaseIn(0), options)
	addEventListener('dragstart', () => releaseIn(0), options)
	// Released where the page is not told, such as out of the window.
	addEventListener('pointermove', ({ buttons, pointerType }) => pointerType === 'mouse' && buttons === 0 && release(), options)
	// Without capture, it is only the window that is left, not what is in it.
	addEventListener('blur', release, { signal })
}

/**
 * The `on:focusout` of what has several controls inside: the field is only left when the focus goes out of all of them. If
 * it goes out by pressing somewhere else, it waits until the press ends: what it says then makes the field taller, and the
 * button under the pointer would move away before getting its click.
 */
export const useFieldLeave = (field: () => undefined | { blur: () => void }) => {
	onMounted(() => {
		if (++fields === 1) addEventListener('pointerdown', hold, true)
		return () => {
			if (--fields === 0) removeEventListener('pointerdown', hold, true)
		}
	})

	return (event: FocusEvent) => {
		if ((event.currentTarget as Element).contains(event.relatedTarget as Node | null)) return
		const leave = () => field()?.blur()
		if (press) waiting.push(leave)
		else leave()
	}
}
