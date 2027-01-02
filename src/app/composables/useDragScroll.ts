import { effect, onMounted } from '@meekojs/meeko'

import type { PointerSample } from '../utils/dragScroll'

import { glide, releaseSpeed, SAMPLE_TIME, wheelStep } from '../utils/dragScroll'
import { ignoreClick } from '../utils/ignoreClick'
import { ROUNDING } from '../utils/scroll'

/** Less than this is a click with an unsteady hand. */
const THRESHOLD = 4

/** What is dragged or selected with the mouse on its own: a press there is not for the row. */
const OWN_DRAG = 'textarea, select, input:not([type="radio"], [type="checkbox"], [type="button"], [type="submit"], [type="reset"]), [contenteditable]:not([contenteditable="false"]), [draggable="true"], [data-grip]'

const listen = (element: Element, signal: AbortSignal) => {
	let drag: AbortController | undefined
	let frame = 0

	const stop = () => cancelAnimationFrame(frame)

	// At once: a row of `data-slide` slides, and it would stay behind the pointer.
	const scrollTo = (left: number) => element.scrollTo({ behavior: 'instant', left })

	/** It goes on after letting go, until it slows down or gets to an end. */
	const slide = (speed: number) => {
		let last = performance.now()
		let position = element.scrollLeft
		const tick = (now: number) => {
			const next = glide(speed, Math.max(0, now - last))
			last = now
			speed = next.speed
			position += next.distance
			scrollTo(position)
			// A browser rounds what it keeps, and at an end it stays where it was.
			if (speed && Math.abs(element.scrollLeft - position) < 2) frame = requestAnimationFrame(tick)
		}
		if (speed) frame = requestAnimationFrame(tick)
	}

	const press = (event: PointerEvent) => {
		// Any press stops it where it is.
		stop()
		drag?.abort()
		// A finger and a pen already drag it, and what something inside took is not for the row.
		if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary || event.defaultPrevented) return
		if (element.scrollWidth <= element.clientWidth + ROUNDING || (event.target as Element).closest(OWN_DRAG)) return
		// On its scrollbar, which is under what it shows.
		if (event.clientY >= element.getBoundingClientRect().top + element.clientTop + element.clientHeight) return

		const listeners = (drag = new AbortController())
		const from = element.scrollLeft
		const samples: PointerSample[] = [{ time: event.timeStamp, x: event.clientX }]
		let isDragging = false

		const finish = (isThrown: boolean, { isHeld = false, now = 0 } = {}) => {
			listeners.abort()
			if (!isDragging) return
			element.removeAttribute('data-drag-scrolling')
			ignoreClick(isHeld)
			if (isThrown && !matchMedia('(prefers-reduced-motion: reduce)').matches) slide(-releaseSpeed(samples, now))
		}

		const options = { capture: true, signal: listeners.signal }

		window.addEventListener(
			'pointermove',
			(next) => {
				if (next.pointerId !== event.pointerId) return
				// It was let go where nobody told, such as over the menu of the browser.
				if (!(next.buttons & 1)) return finish(false)
				const distance = next.clientX - event.clientX
				if (!isDragging) {
					if (Math.abs(distance) < THRESHOLD) return
					isDragging = true
					element.setAttribute('data-drag-scrolling', '')
					element.setPointerCapture(event.pointerId)
				}
				samples.push({ time: next.timeStamp, x: next.clientX })
				while (next.timeStamp - samples[0]!.time > SAMPLE_TIME) samples.shift()
				scrollTo(from - distance)
			},
			options,
		)
		window.addEventListener('pointerup', (next) => next.pointerId === event.pointerId && finish(true, { now: next.timeStamp }), options)
		window.addEventListener('pointercancel', () => finish(false), options)
		// Another window comes in front. That of each element also goes through here.
		window.addEventListener('blur', ({ target }) => target === window && finish(false, { isHeld: true }), options)
		// Nor is its text selected, nor its links and images carried away.
		for (const type of ['dragstart', 'selectstart']) element.addEventListener(type, (start) => start.preventDefault(), { signal: listeners.signal })
	}

	const wheel = (event: WheelEvent) => {
		stop()
		if (event.defaultPrevented) return
		const step = wheelStep(event, element, getComputedStyle(element).direction === 'rtl')
		if (!step) return
		event.preventDefault()
		element.scrollBy({ behavior: 'instant', left: step })
	}

	const on = <Type extends keyof HTMLElementEventMap>(type: Type, run: (event: HTMLElementEventMap[Type]) => void, passive = true) => element.addEventListener(type, run as EventListener, { passive, signal })

	on('pointerdown', press)
	on('wheel', wheel, false)
	on('keydown', stop)
	signal.addEventListener('abort', () => {
		stop()
		drag?.abort()
		element.removeAttribute('data-drag-scrolling')
	})
}

/**
 * A row that overflows sideways is also dragged with the mouse, with a push on letting go, and moved with the wheel:
 * `useDragScroll(() => row.value)`. A finger and a pen already do it. The row brings its `overflow-x: auto`, and
 * `data-fade` to fade where there is more.
 */
export const useDragScroll = (row: () => Element | null | undefined) => {
	onMounted(() =>
		effect(() => {
			const element = row()
			if (!element) return
			const controller = new AbortController()
			listen(element, controller.signal)
			return () => controller.abort()
		}),
	)
}
