import { onCleanup, signal } from '@meekojs/meeko'

import { moveItem, placeAt } from '../utils/reorder'
import { useKeydown } from './useKeydown'
import { useUIMessages } from './useUIMessages'
/** Less than this is a click with an unsteady hand. */
const THRESHOLD = 4

/** This close to an edge, in pixels, what is out of sight comes in, this many pixels each millisecond. */
const EDGE = 48
const SPEED = 0.5

const SETTLE = { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' }

const sum = (sizes: readonly number[]) => sizes.reduce((total, size) => total + size, 0)

const findScroller = (element: Element) => {
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent
	}
	return document.documentElement
}

export interface ReorderOptions<T> {
	/** How many come before those that are seen, such as those of the previous pages. */
	before?: () => number
	/** What the first one is, such as `Portada`. */
	first?: () => string | undefined
	/** All of them, also those that are not seen. */
	items: () => readonly T[]
	/** Which one it is, for a screen reader. */
	nameOf: (item: T) => string
	/** They have to be in their new order when it ends. `to` is where the one that moved is now. */
	onReorder: (items: T[], to: number) => void
}

/**
 * Rows that change places: with the UIReorderGrip of each one, which is dragged or moved with the arrows, or with `move`, for
 * its menu, since not everybody can drag. They are the children of `list`, one under another. `news` is what a screen reader
 * says of the change. Its styles are those of reorder.css.
 */
export const useReorder = <T>(list: () => Element | null | undefined, { before = () => 0, first, items, nameOf, onReorder }: ReorderOptions<T>) => {
	const { fill, messages, number } = useUIMessages()

	const rowsOf = () => [...(list()?.children ?? [])] as HTMLElement[]

	const news = signal('')

	const change = (from: number, to: number) => {
		const item = items()[from]
		if (item === undefined) return
		onReorder(moveItem(items(), from, to), to)
		const role = to === 0 ? first?.() : undefined
		const values = { count: number(items().length), name: nameOf(item), place: number(to + 1) }
		news.value = role ? fill(messages.reorder.newsAs, { ...values, role: role.toLowerCase() }) : fill(messages.reorder.news, values)
		// It leaves the page for a moment, and the focus with it.
		rowsOf()[to - before()]?.querySelector<HTMLElement>('[data-grip]')?.focus()
	}

	/** Leaves the one that is being dragged where it was. */
	let cancel: (() => void) | undefined

	/** By their places among all of them. Each one goes to the new one from where it is seen now, also in the middle of another change. */
	const move = (from: number, to: number) => {
		const tops = new Map(rowsOf().map((row) => [row, row.getBoundingClientRect().top]))
		for (const row of tops.keys()) {
			row.style.removeProperty('translate')
			for (const animation of row.getAnimations()) animation.cancel()
		}
		if (from !== to) change(from, to)
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
		for (const row of rowsOf()) {
			const distance = (tops.get(row) ?? NaN) - row.getBoundingClientRect().top
			if (Math.abs(distance) >= 1) row.animate({ translate: [`0 ${distance}px`, '0 0'] }, SETTLE)
		}
	}

	const gripOf = (target: EventTarget | null) => (target as Element).closest("[data-grip]:not([aria-disabled='true'])")

	/** Among those that are seen. */
	const placeOf = (target: EventTarget | null) => {
		const grip = gripOf(target)
		return grip ? rowsOf().findIndex((row) => row.contains(grip)) : -1
	}

	const step = (way: -1 | 1) => (event: KeyboardEvent) => {
		const from = before() + placeOf(event.target)
		if (items()[from + way] !== undefined) move(from, from + way)
	}

	const isGrip = (key: string) => (event: KeyboardEvent) => event.key === key && placeOf(event.target) >= 0

	const keydown = useKeydown([
		{ handler: step(-1), keys: isGrip('ArrowUp') },
		{ handler: step(1), keys: isGrip('ArrowDown') },
	])

	const press = (event: PointerEvent) => {
		const element = list()
		const grip = gripOf(event.target)
		const rows = rowsOf()
		const from = placeOf(event.target)
		const dragged = rows[from]
		if (!element || !grip || !dragged || rows.length < 2 || event.button !== 0 || !event.isPrimary) return
		cancel?.()

		const topOf = () => element.getBoundingClientRect().top
		const start = event.clientY - topOf()
		const listeners = new AbortController()
		let sizes: number[] = []
		let isLifted = false
		let frame = 0
		let last = 0
		let y = event.clientY
		let to = from

		// From where the list is now: it also moves when what it is in scrolls.
		const follow = () => {
			const distance = Math.min(Math.max(y - topOf() - start, -sum(sizes.slice(0, from))), sum(sizes.slice(from + 1)))
			to = placeAt(sizes, from, distance)
			rows.forEach((row, place) => {
				const isBetween = place !== from && place >= Math.min(from, to) && place <= Math.max(from, to)
				row.style.translate = `0 ${place === from ? distance : isBetween ? Math.sign(from - to) * sizes[from]! : 0}px`
			})
		}

		const scroll = (scroller: Element, elapsed: number) => {
			const isPage = scroller === document.documentElement
			const { bottom, top: edge } = isPage ? { bottom: window.innerHeight, top: 0 } : scroller.getBoundingClientRect()
			// Under what stays at the top, such as the headers of a table.
			const top = edge + (Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0)
			const seen = element.getBoundingClientRect()
			const way = y < top + EDGE && seen.top < top ? -1 : y > bottom - EDGE && seen.bottom > bottom ? 1 : 0
			if (way !== 0) scroller.scrollBy({ behavior: 'instant', top: way * SPEED * elapsed })
		}

		const lift = () => {
			isLifted = true
			sizes = rows.map((row) => row.getBoundingClientRect().height)
			grip.setPointerCapture(event.pointerId)
			element.setAttribute('data-reordering', '')
			dragged.setAttribute('data-dragged', '')
			const scroller = findScroller(element)
			const tick = (now: number) => {
				if (last) scroll(scroller, now - last)
				last = now
				follow()
				frame = requestAnimationFrame(tick)
			}
			frame = requestAnimationFrame(tick)
		}

		const finish = (isDropped: boolean) => {
			listeners.abort()
			cancelAnimationFrame(frame)
			cancel = undefined
			if (!isLifted) return
			// The button that is dragged is not being pressed.
			const ignore = (click: Event) => {
				click.preventDefault()
				click.stopPropagation()
			}
			window.addEventListener('click', ignore, { capture: true })
			setTimeout(() => window.removeEventListener('click', ignore, { capture: true }))
			element.removeAttribute('data-reordering')
			// Some can come or go meanwhile, and the places are no longer those.
			const isSame = rowsOf().every((row, place) => row === rows[place]) && element.children.length === rows.length
			move(before() + from, before() + (isDropped && isSame ? to : from))
			// It is over the others until it gets to its place.
			void Promise.allSettled(dragged.getAnimations().map(({ finished }) => finished)).then(() => {
				if (!dragged.style.translate) dragged.removeAttribute('data-dragged')
			})
		}

		cancel = () => finish(false)

		const on = <Type extends keyof WindowEventMap>(type: Type, run: (event: WindowEventMap[Type]) => void) => window.addEventListener(type, run, { capture: true, signal: listeners.signal })

		on('pointermove', (next) => {
			if (next.pointerId !== event.pointerId) return
			y = next.clientY
			if (!isLifted && Math.abs(y - event.clientY) >= THRESHOLD) lift()
		})
		on('pointerup', (next) => {
			if (next.pointerId !== event.pointerId) return
			y = next.clientY
			if (isLifted) follow()
			finish(true)
		})
		on('pointercancel', () => finish(false))
		// Another window comes in front. That of each element also goes through here.
		on('blur', ({ target }) => target === window && finish(false))
		on('keydown', (pressed) => {
			if (pressed.key !== 'Escape' || !isLifted) return
			// Nor does it close the dialog it is in.
			pressed.preventDefault()
			pressed.stopPropagation()
			finish(false)
		})
	}

	onCleanup(() => cancel?.())

	return { keydown, move, news, press }
}
