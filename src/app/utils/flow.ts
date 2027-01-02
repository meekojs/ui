import type { UIFlowBox } from '../types/flow'
import type { NumberRules } from './number'

import { clampNumber } from './number'

export interface FlowPoint {
	x: number
	y: number
}

export interface FlowSize {
	height: number
	width: number
}

/** How the canvas is seen: what is at `p` in it is at `p * scale + { x, y }` of what is in sight, in pixels. */
export interface FlowView extends FlowPoint {
	scale: number
}

/** The air around what is framed. Under it there is more: its buttons are there. They are also in flowCanvas.css. */
const SIDE = 24
const BOTTOM = 72

/** What is always in sight, at least. */
const PART = 48

/** How far what leaves a card goes before it turns. */
const BEND = 24

/** From the tip of a line to its card, and the size of its arrow. */
const GAP = 3
const ARROW = 5

/** What holds all of them. */
export const flowBounds = (boxes: readonly UIFlowBox[]): UIFlowBox => {
	if (boxes.length === 0) return { height: 0, width: 0, x: 0, y: 0 }
	let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
	for (const { height, width, x, y } of boxes) {
		left = Math.min(left, x)
		top = Math.min(top, y)
		right = Math.max(right, x + width)
		bottom = Math.max(bottom, y + height)
	}
	return { height: bottom - top, width: right - left, x: left, y: top }
}

/** What is there of the canvas, at this point of what is in sight. */
export const flowPoint = ({ scale, x, y }: FlowView, at: FlowPoint): FlowPoint => ({ x: (at.x - x) / scale, y: (at.y - y) / scale })

/** Between which offsets something is whole in sight or, when it does not fit, leaves no more than the air around it. */
const rangeOf = (start: number, length: number, size: number, scale: number, after: number) => {
	const first = SIDE - start * scale
	const last = size - after - (start + length) * scale
	return { fits: last >= first, max: Math.max(first, last), min: Math.min(first, last) }
}

const rangesOf = (box: UIFlowBox, size: FlowSize, scale: number) => ({
	x: rangeOf(box.x, box.width, size.width, scale, SIDE),
	y: rangeOf(box.y, box.height, size.height, scale, BOTTOM),
})

/**
 * All of it in the middle, and never bigger than it is. What does not fit even at the smallest scale starts at its left and
 * at its top, and the rest is cut. The sheet says the same, for the first paint: they go together.
 */
export const flowFit = (box: UIFlowBox, size: FlowSize, { max = 1, min = 0 }: NumberRules): FlowView => {
	const room = { height: size.height - SIDE - BOTTOM, width: size.width - 2 * SIDE }
	const scale = clampNumber(Math.min(1, room.width / box.width, room.height / box.height), { max, min })
	return {
		scale,
		x: SIDE + Math.max(0, room.width - box.width * scale) / 2 - box.x * scale,
		y: SIDE + Math.max(0, room.height - box.height * scale) / 2 - box.y * scale,
	}
}

/** Nearer or further, with what is at this point of what is in sight still there. */
export const flowZoom = (view: FlowView, at: FlowPoint, scale: number): FlowView => {
	const ratio = scale / view.scale
	return { scale, x: at.x - (at.x - view.x) * ratio, y: at.y - (at.y - view.y) * ratio }
}

/** What there is never goes out of sight. From where it was already further, it only comes back. */
export const flowLimit = (next: FlowView, box: UIFlowBox, size: FlowSize, now: FlowPoint): FlowView => {
	const { x, y } = rangesOf(box, size, next.scale)
	return {
		scale: next.scale,
		x: clampNumber(next.x, { max: Math.max(x.max, now.x), min: Math.min(x.min, now.x) }),
		y: clampNumber(next.y, { max: Math.max(y.max, now.y), min: Math.min(y.min, now.y) }),
	}
}

/** Zoomed around a corner, all of it could go away: a part always stays. Otherwise it is left alone, or it would slip from under the pointer. */
export const flowKeep = ({ scale, x, y }: FlowView, box: UIFlowBox, size: FlowSize): FlowView => ({
	scale,
	x: clampNumber(x, { max: size.width - PART - box.x * scale, min: PART - (box.x + box.width) * scale }),
	y: clampNumber(y, { max: size.height - PART - box.y * scale, min: PART - (box.y + box.height) * scale }),
})

/** A decimal more or less is the same place. */
const isIn = (value: number, { fits, max, min }: ReturnType<typeof rangeOf>) => fits && value >= min - 0.5 && value <= max + 0.5

/** Whether all of it is in sight, in each direction. */
export const flowSeen = (view: FlowView, box: UIFlowBox, size: FlowSize) => {
	const { x, y } = rangesOf(box, size, view.scale)
	return { x: isIn(view.x, x), y: isIn(view.y, y) }
}

/** What moves it: a pointer that holds it, a finger that also scrolls the page, or a wheel. */
export type FlowMove = 'drag' | 'touch' | 'wheel'

/**
 * How it is seen after moving it. One that also scrolls the page does not move what is already whole in sight that way. A
 * wheel is never quite straight: where it goes most says whose it is, and when that is the page nothing moves here.
 */
export const flowPan = (view: FlowView, by: FlowPoint, box: UIFlowBox, size: FlowSize, move: FlowMove): FlowView => {
	const isSeen = move === 'drag' ? { x: false, y: false } : flowSeen(view, box, size)
	const next = flowLimit({ scale: view.scale, x: view.x + (isSeen.x ? 0 : by.x), y: view.y + (isSeen.y ? 0 : by.y) }, box, size, view)
	const main = Math.abs(by.x) > Math.abs(by.y) ? 'x' : 'y'
	return move === 'wheel' && next[main] === view[main] ? view : next
}

/** Only as much as it takes to see it whole. What does not fit is seen from its start. */
export const flowReveal = (view: FlowView, box: UIFlowBox, size: FlowSize): FlowView => {
	const { x, y } = rangesOf(box, size, view.scale)
	return { scale: view.scale, x: x.fits ? clampNumber(view.x, x) : x.max, y: y.fits ? clampNumber(view.y, y) : y.max }
}

/** In the middle, as near as it was. */
export const flowCenter = ({ scale }: FlowView, box: UIFlowBox, size: FlowSize): FlowView => {
	const { x, y } = rangesOf(box, size, scale)
	return { scale, x: (x.min + x.max) / 2, y: (y.min + y.max) / 2 }
}

/**
 * What a finger that goes up or down does: when everything is in sight it scrolls the page, and the canvas does not trap it.
 * When not, only where there is nothing more of the canvas that way.
 */
export const flowTouch = (view: FlowView, box: UIFlowBox, size: FlowSize): 'none' | 'pan-down' | 'pan-up' | 'pan-y' => {
	const { y } = rangesOf(box, size, view.scale)
	if (isIn(view.y, y)) return 'pan-y'
	if (view.y >= y.max - 0.5) return 'pan-up'
	return view.y <= y.min + 0.5 ? 'pan-down' : 'none'
}

/** To the closest line of a grid. Without one, to a whole pixel: dragged from far away, it would have decimals. */
export const flowSnap = (value: number, step = 0) => (step > 0 ? Math.round(value / step) * step : Math.round(value)) + 0

const middleOf = ({ height, width, x, y }: UIFlowBox): FlowPoint => ({ x: x + width / 2, y: y + height / 2 })

const write = (...points: FlowPoint[]) => points.map(({ x, y }) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join(' ')

/** The line from a box to another one, with its arrow: it leaves and arrives by the sides that face each other. */
export const flowPath = (from: UIFlowBox, to: UIFlowBox) => {
	const [start, end] = [middleOf(from), middleOf(to)]
	const [across, down] = [end.x - start.x, end.y - start.y]
	// How much room there is between them, each way.
	const isAcross = Math.abs(across) - (from.width + to.width) / 2 >= Math.abs(down) - (from.height + to.height) / 2
	const way = Math.sign(isAcross ? across : down) || 1
	/** A point this far from another one: forward, and to its side. */
	const go = ({ x, y }: FlowPoint, forward: number, side = 0): FlowPoint => (isAcross ? { x: x + forward * way, y: y + side } : { x: x + side, y: y + forward * way })
	const first = go(start, (isAcross ? from.width : from.height) / 2)
	const last = go(end, (isAcross ? to.width : to.height) / -2 - GAP)
	const bend = Math.max(Math.abs(isAcross ? last.x - first.x : last.y - first.y) / 2, BEND)
	return {
		d: `M${write(first)}C${write(go(first, bend), go(last, -bend), last)}M${write(go(last, -ARROW, -ARROW))}L${write(last, go(last, -ARROW, ARROW))}`,
		/** Halfway, for its text. */
		middle: { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 },
	}
}
