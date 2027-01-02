import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { UIFlowBox } from '../src/app/types/flow.ts'
import type { FlowMove, FlowView } from '../src/app/utils/flow.ts'

import { flowBounds, flowCenter, flowFit, flowKeep, flowLimit, flowPan, flowPath, flowPoint, flowReveal, flowSnap, flowTouch, flowZoom } from '../src/app/utils/flow.ts'

const box = (x: number, y: number, width: number, height: number): UIFlowBox => ({ height, width, x, y })
const view = (x: number, y: number, scale = 1): FlowView => ({ scale, x, y })

/** 24 px of air around, and 72 under it: there is room for 452 × 304. */
const size = { height: 400, width: 500 }

test('what holds several boxes, also with negative places', () => {
	const cases: [boxes: UIFlowBox[], expected: UIFlowBox][] = [
		[[], box(0, 0, 0, 0)],
		[[box(10, 20, 30, 40)], box(10, 20, 30, 40)],
		[[box(-50, 0, 20, 20), box(100, 60, 20, 20)], box(-50, 0, 170, 80)],
	]

	for (const [boxes, expected] of cases) assert.deepEqual(flowBounds(boxes), expected)
})

test('all of it is framed in the middle, never bigger than it is, and what does not fit starts at its corner', () => {
	const cases: [what: string, content: UIFlowBox, min: number, expected: FlowView][] = [
		['small', box(0, 0, 252, 104), 0.25, view(124, 124)],
		['small and away from the corner', box(1000, -500, 252, 104), 0.25, view(-876, 624)],
		['twice as wide', box(0, 0, 904, 304), 0.25, view(24, 100, 0.5)],
		['twice as tall', box(0, 0, 452, 608), 0.25, view(137, 24, 0.5)],
		['too wide even at the smallest scale', box(0, 0, 904, 304), 0.75, view(24, 62, 0.75)],
		['without anything', box(0, 0, 0, 0), 0.25, view(250, 176)],
	]

	for (const [what, content, min, expected] of cases) assert.deepEqual(flowFit(content, size, { max: 2, min }), expected, what)
})

test('a zoom leaves what is under the pointer where it was', () => {
	const cases: [now: FlowView, at: { x: number; y: number }, scale: number][] = [
		[view(0, 0), { x: 100, y: 50 }, 2],
		[view(-300, 40, 0.5), { x: 20, y: 390 }, 1.25],
		[view(70, -10, 2), { x: 0, y: 0 }, 0.25],
	]

	for (const [now, at, scale] of cases) {
		const next = flowZoom(now, at, scale)
		const [before, after] = [flowPoint(now, at), flowPoint(next, at)]
		assert.equal(next.scale, scale)
		assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 1e-9, JSON.stringify({ after, before }))
	}
})

test('what there is cannot be lost out of sight, and what was already further is not pulled back', () => {
	const small = box(0, 0, 100, 100)
	const big = box(0, 0, 1000, 1000)
	const cases: [what: string, content: UIFlowBox, next: FlowView, now: FlowView, expected: FlowView][] = [
		['one that fits goes up to the edges', small, view(-900, 900), view(24, 24), view(24, 228)],
		['and anywhere between them', small, view(200, 150), view(24, 24), view(200, 150)],
		['one that does not fit shows its start', big, view(300, 300), view(24, 24), view(24, 24)],
		['or its end', big, view(-5000, -5000), view(24, 24), view(-524, -672)],
		['from further, only back', big, view(80, 24), view(100, 24), view(80, 24)],
		['and never further', big, view(200, 24), view(100, 24), view(100, 24)],
	]

	for (const [what, content, next, now, expected] of cases) assert.deepEqual(flowLimit(next, content, size, now), expected, what)
})

test('what is whole in sight is left to the page, and a wheel goes where it goes most', () => {
	/** Too wide, and whole in sight from top to bottom. */
	const wide = box(0, 0, 1000, 100)
	const cases: [what: string, by: [x: number, y: number], move: FlowMove, expected: [x: number, y: number]][] = [
		['dragged, all ways', [-10, 20], 'drag', [-10, 20]],
		['with a finger, only what does not fit', [-10, 20], 'touch', [-10, 0]],
		['a wheel that goes up or down is for the page', [-2, 40], 'wheel', [0, 0]],
		['and also when it goes both ways alike', [-20, -20], 'wheel', [0, 0]],
		['one that goes across is not', [-40, 2], 'wheel', [-40, 0]],
		['unless there is no more that way', [40, 2], 'wheel', [0, 0]],
	]

	for (const [what, [x, y], move, [left, top]] of cases) assert.deepEqual(flowPan(view(24, 100), { x, y }, wide, size, move), view(24 + left, 100 + top), what)
})

test('a zoom only moves what would go away whole', () => {
	const cases: [next: FlowView, expected: FlowView][] = [
		[view(-60, 380), view(-52, 352)],
		[view(470, -20), view(452, -20)],
		[view(-20, 340), view(-20, 340)],
	]

	for (const [next, expected] of cases) assert.deepEqual(flowKeep(next, box(0, 0, 100, 100), size), expected)
})

test('revealing moves only as much as it takes', () => {
	const cases: [what: string, now: FlowView, content: UIFlowBox, expected: FlowView][] = [
		['already in sight', view(0, 0), box(50, 50, 100, 100), view(0, 0)],
		['to the right and under', view(0, 0), box(600, 500, 100, 100), view(-224, -272)],
		['to the left and over', view(0, 0), box(-100, -100, 50, 50), view(124, 124)],
		['from further away', view(0, 0, 0.5), box(1200, 50, 100, 100), view(-174, 0, 0.5)],
		['bigger than what is seen', view(0, 0), box(100, 0, 900, 900), view(-76, 24)],
	]

	for (const [what, now, content, expected] of cases) assert.deepEqual(flowReveal(now, content, size), expected, what)
})

test('centering keeps the scale', () => {
	assert.deepEqual(flowCenter(view(-999, 5, 0.5), box(0, 0, 200, 200), size), view(200, 126, 0.5))
	assert.deepEqual(flowCenter(view(0, 0, 2), box(0, 0, 1000, 1000), size), view(-750, -824, 2))
})

test('a finger scrolls the page where there is nothing more of the canvas that way', () => {
	const cases: [now: FlowView, content: UIFlowBox, expected: string][] = [
		[view(24, 24), box(0, 0, 2000, 100), 'pan-y'],
		[view(24, 24), box(0, 0, 100, 1000), 'pan-up'],
		[view(24, -672), box(0, 0, 100, 1000), 'pan-down'],
		[view(24, -300), box(0, 0, 100, 1000), 'none'],
		[view(24, -60), box(0, 0, 100, 100), 'pan-down'],
	]

	for (const [now, content, expected] of cases) assert.equal(flowTouch(now, content, size), expected, JSON.stringify(now))
})

test('it goes to the closest line of a grid, or to a whole pixel', () => {
	const cases: [value: number, step: number | undefined, expected: number][] = [
		[13.4, undefined, 13],
		[13.4, 0, 13],
		[31, 20, 40],
		[29, 20, 20],
		[-31, 20, -40],
		[-4, 20, 0],
	]

	for (const [value, step, expected] of cases) assert.equal(flowSnap(value, step), expected, `${value} by ${step}`)
})

test('a line leaves and arrives by the sides that face each other, and its text goes halfway', () => {
	const from = box(0, 0, 100, 40)
	const cases: [what: string, to: UIFlowBox, start: string, tip: string, middle: { x: number; y: number }][] = [
		['to the right', box(200, 0, 100, 40), 'M100 20C', '197 20', { x: 148.5, y: 20 }],
		['to the left', box(-200, 0, 100, 40), 'M0 20C', '-97 20', { x: -48.5, y: 20 }],
		['under', box(0, 200, 100, 40), 'M50 40C', '50 197', { x: 50, y: 118.5 }],
		['over', box(0, -200, 100, 40), 'M50 0C', '50 -157', { x: 50, y: -78.5 }],
		['in the same place', box(0, 0, 100, 40), 'M50 40C', '50 -3', { x: 50, y: 18.5 }],
	]

	for (const [what, to, start, tip, middle] of cases) {
		const path = flowPath(from, to)
		assert.ok(path.d.startsWith(start), `${what}: ${path.d}`)
		// The line ends where the two sides of its arrow meet.
		assert.ok(path.d.includes(` ${tip}M`) && path.d.includes(`L${tip} `), `${what}: ${path.d}`)
		assert.deepEqual(path.middle, middle, what)
	}
})
