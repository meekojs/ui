import { onMounted, signal } from '@meekojs/meeko'

import type { FlowMove, FlowPoint } from '../utils/flow'

import { canScroll } from '../utils/canScroll'
import { findScroller } from '../utils/findScroller'
import { ignoreClick } from '../utils/ignoreClick'
import { clampNumber } from '../utils/number'

/** Less than this is a click with an unsteady hand. */
const THRESHOLD = 4

/** This close to an edge, in pixels, what is out of sight comes in, this many pixels each millisecond. */
const EDGE = 32
const SPEED = 0.5

/** A notch of a mouse wheel is many times what a trackpad says each time: this is the most that counts, and what doubles the size. */
const NOTCH = 30
const DOUBLE = 50

/** What the browsers that count the wheel by lines mean by one. */
const LINE = 16

/** Without another turn of the wheel in this time, it has stopped. */
const REST = 150

/** What is being dragged. The points are those of the canvas, and not of what is in sight. */
export interface FlowGrab {
	/** It goes back to where it was. */
	cancel: () => void
	drop: () => void
	move: (at: FlowPoint) => void
}

export interface FlowGestureOptions {
	/** What is taken by dragging from here. Without anything, it is the canvas that moves. */
	grab: (target: Element, at: FlowPoint) => FlowGrab | undefined
	/** What is there, at this point of what is in sight. */
	locate: (at: FlowPoint) => FlowPoint
	/** Returns how far it went. */
	pan: (by: FlowPoint, move: FlowMove) => FlowPoint
	/** This many times nearer, around this point of what is in sight. */
	zoom: (at: FlowPoint, times: number) => void
}

/**
 * What a mouse, a finger or two and a wheel do to a canvas. It knows nothing of what there is in it. `state` says what is
 * going on: `drag` while it is being dragged, and `wheel` while the wheel turns.
 */
export const useFlowGestures = (element: () => HTMLElement | null | undefined, { grab, locate, pan, zoom }: FlowGestureOptions) => {
	const state = signal<'' | 'drag' | 'wheel'>('')

	onMounted(() => {
		const view = element()
		if (!view) return

		/** In the window, and not in the canvas, which also moves when a finger takes the page along. */
		const pointOf = ({ clientX, clientY }: MouseEvent): FlowPoint => ({ x: clientX, y: clientY })

		/** The same point, from the corner of what is in sight. */
		const inside = ({ x, y }: FlowPoint): FlowPoint => {
			const { left, top } = view.getBoundingClientRect()
			return { x: x - left, y: y - top }
		}

		/** Each finger that is on it, or the mouse, and where it was last. */
		const pointers = new Map<number, FlowPoint>()

		/** Before the button is let go, `isHeld`: its click is still to come. */
		let end: ((isDropped: boolean, isHeld?: boolean) => void) | undefined

		const start = (first: PointerEvent) => {
			const listeners = new AbortController()
			const target = first.target as Element
			const origin = pointOf(first)
			const isFinger = first.pointerType === 'touch'
			let taken: FlowGrab | undefined
			let isLifted = false
			let at = origin
			let frame = 0
			let last = 0

			// Near an edge, what is out of sight comes in: only the one it is being taken to.
			const tick = (now: number) => {
				const size = { x: view.clientWidth, y: view.clientHeight }
				const place = inside(at)
				const wayOf = (axis: 'x' | 'y') => {
					const way = place[axis] < EDGE ? -1 : place[axis] > size[axis] - EDGE ? 1 : 0
					return way === Math.sign(at[axis] - origin[axis]) ? way : 0
				}
				const far = last ? (now - last) * SPEED : 0
				last = now
				const by = { x: -wayOf('x') * far, y: -wayOf('y') * far }
				if (by.x || by.y) {
					pan(by, 'drag')
					taken?.move(locate(place))
				}
				frame = requestAnimationFrame(tick)
			}

			const lift = (event: PointerEvent) => {
				isLifted = true
				state.value = 'drag'
				// Only now: with it from the start, the click would be of the canvas, and not of what was pressed.
				view.setPointerCapture(event.pointerId)
				if (pointers.size > 1) return
				taken = grab(target, locate(inside(origin)))
				if (taken) frame = requestAnimationFrame(tick)
			}

			const leave = (isDropped: boolean) => {
				cancelAnimationFrame(frame)
				if (isDropped) taken?.drop()
				else taken?.cancel()
				taken = undefined
			}

			end = (isDropped, isHeld = false) => {
				listeners.abort()
				pointers.clear()
				end = undefined
				if (!isLifted) return
				ignoreClick(isHeld)
				state.value = ''
				leave(isDropped)
			}

			const move = (event: PointerEvent) => {
				const before = pointers.get(event.pointerId)
				if (!before) return
				// Let go where the page could not hear it, as over a menu of the browser.
				if (!(event.buttons & 1)) return end?.(false)
				at = pointOf(event)
				if (!isLifted) {
					if (Math.hypot(at.x - before.x, at.y - before.y) < THRESHOLD) return
					lift(event)
				}
				pointers.set(event.pointerId, at)
				if (taken) return taken.move(locate(inside(at)))
				const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1]
				if (other) {
					const apart = (point: FlowPoint) => Math.max(Math.hypot(point.x - other.x, point.y - other.y), 1)
					pan({ x: (at.x - before.x) / 2, y: (at.y - before.y) / 2 }, 'drag')
					zoom(inside({ x: (at.x + other.x) / 2, y: (at.y + other.y) / 2 }), apart(at) / apart(before))
					return
				}
				const by = { x: at.x - before.x, y: at.y - before.y }
				const gone = pan(by, isFinger ? 'touch' : 'drag')
				// The page takes over where there is no more canvas, as with anything that scrolls inside another.
				if (isFinger && gone.y !== by.y) findScroller(view).scrollBy({ behavior: 'instant', top: gone.y - by.y })
			}

			const release = (isDropped: boolean) => (event: PointerEvent) => {
				if (!pointers.delete(event.pointerId) || pointers.size > 0) return
				end?.(isDropped)
			}

			const on = <Type extends keyof WindowEventMap>(type: Type, run: (event: WindowEventMap[Type]) => void) => window.addEventListener(type, run, { capture: true, signal: listeners.signal })

			on('pointermove', move)
			on('pointerup', release(true))
			on('pointercancel', release(false))
			// Another window comes in front. That of each element also goes through here.
			on('blur', ({ target: left }) => left === window && end?.(false, true))
			on('keydown', (event) => {
				if (event.key !== 'Escape' || !taken) return
				// Nor does it close the dialog it is in.
				event.preventDefault()
				event.stopPropagation()
				end?.(false, true)
			})
			// A second finger: whatever the first one was dragging goes back, and the two of them zoom.
			on('pointerdown', (event) => {
				if (pointers.size !== 1 || !view.contains(event.target as Element)) return
				leave(false)
				pointers.set(event.pointerId, pointOf(event))
				if (!isLifted) lift(event)
			})
		}

		const press = (event: PointerEvent) => {
			// In a field of a card, dragging chooses its text.
			if (pointers.size > 0 || event.button !== 0 || (event.target as Element).closest('input, select, textarea, [contenteditable]')) return
			pointers.set(event.pointerId, pointOf(event))
			start(event)
		}

		let resting: ReturnType<typeof setTimeout> | undefined

		const rest = () => {
			if (state.value === 'drag') return
			state.value = 'wheel'
			clearTimeout(resting)
			resting = setTimeout(() => {
				if (state.value === 'wheel') state.value = ''
			}, REST)
		}

		const wheel = (event: WheelEvent) => {
			const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? view.clientHeight : 1
			const [x, y] = [event.deltaX * unit, event.deltaY * unit]
			// Two fingers on a trackpad also come as a wheel with Ctrl. Never to the page, which would be the one to grow.
			if (event.ctrlKey || event.metaKey) {
				event.preventDefault()
				zoom(inside(pointOf(event)), 2 ** (-clampNumber(y, { max: NOTCH, min: -NOTCH }) / DOUBLE))
				return rest()
			}
			const by = event.shiftKey && x === 0 ? { x: y, y: 0 } : { x, y }
			// A list or a field of a card goes first, while it has more to show.
			for (let inner = event.target as Element | null; inner && inner !== view; inner = inner.parentElement) if (canScroll(inner, by)) return
			const gone = pan({ x: -by.x, y: -by.y }, 'wheel')
			// When there is no more canvas that way, the page goes on.
			if (!gone.x && !gone.y) return
			event.preventDefault()
			rest()
		}

		// A photo or a link of a card would be dragged by the browser.
		const keep = (event: Event) => event.preventDefault()

		view.addEventListener('pointerdown', press)
		view.addEventListener('wheel', wheel, { passive: false })
		view.addEventListener('dragstart', keep)
		return () => {
			clearTimeout(resting)
			end?.(false, true)
			view.removeEventListener('pointerdown', press)
			view.removeEventListener('wheel', wheel)
			view.removeEventListener('dragstart', keep)
		}
	})

	return state
}
