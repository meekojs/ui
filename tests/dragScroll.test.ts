import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { glide, MAX_SPEED, releaseSpeed, wheelStep } from '../src/app/utils/dragScroll'

/** The pointer in `x`, one sample every 10 ms from the first moment. */
const samples = (...places: number[]) => places.map((x, place) => ({ time: place * 10, x }))

describe('releaseSpeed', () => {
	const cases = [
		{ name: 'what it did in the last moments, in pixels each millisecond', moves: samples(0, 10, 20), now: 20, expected: 1 },
		{ name: 'to the left, negative', moves: samples(100, 80), now: 10, expected: -2 },
		{ name: 'no more than the most, however hard the flick', moves: samples(0, 500), now: 10, expected: MAX_SPEED },
		{ name: 'no more than the most, also to the left', moves: samples(500, 0), now: 10, expected: -MAX_SPEED },
		{ name: 'nothing for a pointer that stopped before letting go', moves: samples(0, 100), now: 500, expected: 0 },
		{
			name: 'only what it did lately counts',
			moves: [
				{ time: 0, x: 0 },
				{ time: 500, x: 300 },
				{ time: 550, x: 350 },
			],
			now: 550,
			expected: 1,
		},
		{ name: 'nothing for a move too slow to follow', moves: samples(0, 0.2), now: 10, expected: 0 },
		{ name: 'nothing with a single sample', moves: samples(0), now: 0, expected: 0 },
	]
	for (const { expected, moves, name, now } of cases) test(name, () => assert.equal(releaseSpeed(moves, now), expected))
})

describe('glide', () => {
	const run = (speed: number, frame: number) => {
		let distance = 0
		let time = 0
		while (speed !== 0) {
			const next = glide(speed, frame)
			distance += next.distance
			speed = next.speed
			time += frame
		}
		return { distance, time }
	}

	test('slows down until it rests', () => {
		const first = glide(2, 16)
		assert.ok(first.speed > 0 && first.speed < 2)
		assert.ok(first.distance > 0 && first.distance < 32)
		assert.ok(run(2, 16).time < 3000)
	})

	test('goes as far on a screen of 60 frames as on one of 120', () => {
		assert.ok(Math.abs(run(2, 16).distance - run(2, 8).distance) < 10)
	})

	test('goes the same way back', () => {
		assert.equal(glide(-2, 16).distance, -glide(2, 16).distance)
	})
})

describe('wheelStep', () => {
	const wheel = { ctrlKey: false, deltaMode: 0, deltaX: 0, deltaY: 100, metaKey: false, shiftKey: false }
	const row = { clientWidth: 300, scrollLeft: 0, scrollWidth: 900 }

	const cases = [
		{ name: 'moves a row that overflows sideways', expected: 100 },
		{ name: 'counts lines as pixels of a line', event: { deltaMode: 1, deltaY: 3 }, expected: 48 },
		{ name: 'counts a page as the width of the row', event: { deltaMode: 2, deltaY: 1 }, expected: 300 },
		{ name: 'goes back from the end', event: { deltaY: -100 }, place: { scrollLeft: 600 }, expected: -100 },
		{ name: 'goes on to the left in a row from right to left', rtl: true, expected: -100 },
		{ name: 'leaves to the page a row that fits', place: { scrollWidth: 300 }, expected: 0 },
		{ name: 'leaves to the page a row at its end', place: { scrollLeft: 600 }, expected: 0 },
		{ name: 'leaves to the page a row at its start, going up', event: { deltaY: -100 }, expected: 0 },
		{ name: 'leaves the zoom of Ctrl', event: { ctrlKey: true }, expected: 0 },
		{ name: 'leaves a shortcut with Meta', event: { metaKey: true }, expected: 0 },
		{ name: 'leaves Shift, which already goes sideways', event: { shiftKey: true }, expected: 0 },
		{ name: 'leaves a touchpad that goes sideways on its own', event: { deltaX: 120 }, expected: 0 },
	]
	for (const { event, expected, name, place, rtl = false } of cases) test(name, () => assert.equal(wheelStep({ ...wheel, ...event }, { ...row, ...place }, rtl), expected))
})
