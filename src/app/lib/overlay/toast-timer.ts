/** Milliseconds that a toast stays when it has no `duration`. */
export const toastDefaultDuration = 5000

/** What a toast with `action`, `actions` or `color="danger"` stays when it has no `duration`: time to reach the action, or to read an error. */
export const toastLongDuration = 10_000

/** The longest delay of a browser timer: past it, `setTimeout` fires at once. */
const longestDelay = 2 ** 31 - 1

/** What decides how long a toast stays. */
interface ToastDurationSource {
	readonly duration?: number | undefined
	readonly color?: string | undefined
	/** Whether it has actions, whether as a prop (`useToast().add`) or as the `actions` snippet. */
	readonly actions?: unknown
	/** The button of `useToast().add`, built from data. */
	readonly action?: unknown
}

/** The milliseconds until a toast closes, zero if it stays: its own `duration` always wins, and one longer than a timer can count (`Infinity`) keeps it. */
export function toastDuration({ duration, color, action, actions }: ToastDurationSource): number {
	if (duration !== undefined && !Number.isNaN(duration)) return duration > longestDelay ? 0 : Math.max(0, duration)
	return action || actions || color === 'danger' ? toastLongDuration : toastDefaultDuration
}

/** The reasons for which a toast holds its timer, besides the page being hidden. */
export type ToastHold = 'pointer' | 'focus' | 'swipe'

export interface ToastTimer {
	/** Whether the toast itself is under the pointer, has the focus or is being dragged. */
	readonly held: boolean
	/** Holds or releases the timers of the stack for a reason: they run only when nothing holds any of them and the page is visible. */
	hold(reason: ToastHold, held: boolean): void
	/** Runs or waits, by what holds the stack now. */
	sync(): void
	/** Stops the timer, which does not start again, and lets go of the stack and of the page. */
	dispose(): void
}

/** What the toasts of a host share. */
export interface ToastStack {
	/** Their timers, by the ID of the toast. */
	readonly timers: Map<number, ToastTimer>
	/** What had the focus before it came into the toasts: it gets it back when the last one goes. */
	returnTo: HTMLElement | null
}

export const createToastStack = (): ToastStack => ({ timers: new Map(), returnTo: null })

interface ToastTimerOptions {
	readonly page?: Pick<Document, 'addEventListener' | 'hidden' | 'removeEventListener'>
	/** The timers of the stack, to which this one adds itself under `id`. */
	readonly timers?: Map<number, ToastTimer>
	readonly id?: number | undefined
}

/**
 * The auto-dismiss timer of a toast. It runs for `duration` ms in all, and pauses (keeping what is left) while the page is
 * hidden (a reader who is in another tab does not find the message gone) and while any toast of its stack is under the
 * pointer, has the focus or is dragged: one that left would move the others from under the pointer. `duration` of zero or
 * less never expires. `expire` runs once.
 */
export function createToastTimer(duration: number, expire: () => void, { page = document, timers = new Map(), id = 0 }: ToastTimerOptions = {}): ToastTimer {
	const holds = new Set<ToastHold>()
	let remaining = Math.max(0, duration)
	let pending: ReturnType<typeof setTimeout> | undefined
	let started = 0
	let disposed = false
	const pause = (): void => {
		if (pending === undefined) return
		clearTimeout(pending)
		pending = undefined
		remaining = Math.max(0, remaining - (Date.now() - started))
	}
	const syncStack = (): void => {
		for (const other of timers.values()) other.sync()
	}
	const timer: ToastTimer = {
		get held() {
			return holds.size > 0
		},
		hold(reason, held) {
			if (disposed) return
			if (held) holds.add(reason)
			else holds.delete(reason)
			syncStack()
		},
		sync() {
			if (page.hidden || [...timers.values()].some((other) => other.held)) return pause()
			if (pending !== undefined || duration <= 0) return
			started = Date.now()
			pending = setTimeout(() => {
				timer.dispose()
				expire()
			}, remaining)
		},
		dispose() {
			if (disposed) return
			disposed = true
			clearTimeout(pending)
			page.removeEventListener('visibilitychange', timer.sync)
			timers.delete(id)
			syncStack()
		},
	}
	timers.set(id, timer)
	page.addEventListener('visibilitychange', timer.sync)
	timer.sync()
	return timer
}
