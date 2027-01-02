import type { ContextKey } from '@meekojs/meeko'

import { computed, inject, onMounted, provide, signal, useId } from '@meekojs/meeko'

import type { UIByWidth, UIToastEntry, UIToastOptions, UIToastPlace } from '../types/ui'

import { needsApp } from '../utils/needsApp'
/** The most at once: with more, there is no time to read them, and on a phone they cover the page. */
const MAX_TOASTS = 3

/** Enough to read a few words. */
const SHORT_TIME = 5000

/** An error takes longer to read, and an action also has to be reached. */
const LONG_TIME = 10_000

// Of the whole app, so any code can notify, also outside of a component. Only the browser writes in them: on the server
// they would be shared by every visitor.
const toasts = signal<readonly UIToastEntry[]>([])

const hosts = signal<readonly string[]>([])

let lastId = 0

/** The mark makes it go out, and once it is out of sight it is dropped. */
const remove = (id: number) => {
	toasts.value = toasts.value.map((toast) => (toast.id === id ? { ...toast, isLeaving: true } : toast))
}

const drop = (id: number) => {
	toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

/**
 * What goes over everything after the notices, such as a part in full screen, would cover them: they go over it again,
 * without coming in once more.
 */
export const raiseToasts = () => {
	const layers = document.querySelectorAll<HTMLElement>('.ui-toasts:popover-open')
	if (layers.length === 0) return
	toasts.value = toasts.value.map((toast) => ({ ...toast, isMoved: true }))
	for (const layer of layers) {
		layer.hidePopover()
		layer.showPopover()
	}
}

const add = (options: UIToastOptions) => {
	if (typeof window === 'undefined') throw new Error('A toast can only be added in the browser')
	needsApp('useToast')
	const id = ++lastId
	const remaining = options.duration ?? (options.action || options.status === 'danger' ? LONG_TIME : SHORT_TIME)
	toasts.value = [...toasts.value, { ...options, id, clock: { remaining }, isLeaving: false, isMoved: false }]
	const staying = toasts.value.filter((toast) => !toast.isLeaving)
	const oldest = staying.find((toast) => toast.duration !== Infinity && toast.id !== id)
	if (staying.length > MAX_TOASTS && oldest) remove(oldest.id)
	return id
}

/** Brief notices of what just happened: `add({ title: 'Guardado' })`. UIApp shows them. */
export const useToast = () => ({ add, remove })

/** They go to another place as they are, without coming in again. */
const move = (next: readonly string[]) => {
	hosts.value = next
	toasts.value = toasts.value.map((toast) => ({ ...toast, isMoved: true }))
}

// Not a plain symbol: a reload of this file while developing would leave the notices without theirs.
const placeKey = Symbol.for('ui-toast-place') as ContextKey<() => UIByWidth<UIToastPlace>>

const defaultPlace: UIByWidth<UIToastPlace> = { narrow: 'bottom-right', wide: 'bottom-right' }

/** A dialog that is not in UIApp also has its notices. */
const injectToastPlace = () => {
	try {
		return inject(placeKey)
	} catch {
		return () => defaultPlace
	}
}

/** For UIApp: where they come out, also in the dialogs. */
export const provideToastPlace = (place: () => UIByWidth<UIToastPlace> | UIToastPlace) =>
	provide(placeKey, () => {
		const value = place()
		return typeof value === 'string' ? { narrow: value, wide: value } : value
	})

/**
 * For UIToast. There is one in UIApp and one in each open dialog, because a dialog leaves out all the rest: nobody could
 * press a notice of the page, and a screen reader would not say it. The last one to arrive shows them all.
 */
export const useToastHost = () => {
	const id = useId()

	const place = computed(injectToastPlace())

	onMounted(() => {
		move([...hosts.value, id])
		return () => move(hosts.value.filter((host) => host !== id))
	})

	const shown = computed(() => (hosts.value.at(-1) === id ? toasts.value : []))

	return { drop, place, shown }
}
