/*
 * The numbers of `useDragScroll`: how hard a row is thrown, how it slows down and what a wheel moves it. Speeds are in
 * pixels each millisecond, and times in milliseconds.
 */

import { clampNumber } from './number'
import { hasRoom } from './scroll'

/** Where the pointer was, and when. */
export interface PointerSample {
	time: number
	x: number
}

/** Only what the pointer did this long before letting go counts: one that stopped first gives no push. */
export const SAMPLE_TIME = 100

/** With more, a flick would take the row to its other end without showing what is in between. */
export const MAX_SPEED = 3

/** Slower than this there is no push, and one that slows down to `REST_SPEED` is at rest. */
const PUSH_SPEED = 0.05
const REST_SPEED = 0.02

/** In this long the speed falls to a third. */
const FRICTION_TIME = 325

/** What a wheel that counts in lines moves with each one, in pixels. */
const LINE = 16

/** How fast the pointer was going when it let go, at `now`. */
export const releaseSpeed = (samples: readonly PointerSample[], now: number) => {
	const recent = samples.filter(({ time }) => now - time <= SAMPLE_TIME)
	const first = recent[0]
	const last = recent.at(-1)
	if (!first || !last || last.time <= first.time) return 0
	const speed = (last.x - first.x) / (last.time - first.time)
	return Math.abs(speed) < PUSH_SPEED ? 0 : clampNumber(speed, { max: MAX_SPEED, min: -MAX_SPEED })
}

/** What a thrown row goes on in `elapsed`, and how fast it still is. The same with any frame rate. */
export const glide = (speed: number, elapsed: number) => {
	const left = speed * Math.exp(-elapsed / FRICTION_TIME)
	return { distance: (speed - left) * FRICTION_TIME, speed: Math.abs(left) < REST_SPEED ? 0 : left }
}

type Wheel = Pick<WheelEvent, 'ctrlKey' | 'deltaMode' | 'deltaX' | 'deltaY' | 'metaKey' | 'shiftKey'>

type Row = Pick<Element, 'clientWidth' | 'scrollLeft' | 'scrollWidth'>

/**
 * What a wheel moves the `scrollLeft` of a row, or 0 to leave it to the browser: with Ctrl it zooms, with Shift or a
 * touchpad it already goes sideways, and one that fits or is at its end lets the page go on.
 */
export const wheelStep = ({ ctrlKey, deltaMode, deltaX, deltaY, metaKey, shiftKey }: Wheel, { clientWidth, scrollLeft, scrollWidth }: Row, isRtl: boolean) => {
	if (ctrlKey || metaKey || shiftKey || Math.abs(deltaX) >= Math.abs(deltaY)) return 0
	const distance = deltaY * (deltaMode === 1 ? LINE : deltaMode === 2 ? clientWidth : 1)
	// From right to left, the end is at the other side and `scrollLeft` is negative.
	if (!hasRoom(distance, Math.abs(scrollLeft), clientWidth, scrollWidth)) return 0
	return isRtl ? -distance : distance
}
