import assert from 'node:assert/strict'
import { test } from 'node:test'

import { chartArea, chartDots, chartIndexAt, chartLabelNeeds, chartLabelWidth, chartLine, chartScale, readChartValue, readSparkline, stackChart } from '../src/app/utils/chart.ts'

test('the axis goes from a round number to another one, with all the values inside', () => {
	const cases: [values: (null | number)[], options: Parameters<typeof chartScale>[1], ticks: number[]][] = [
		[[12, 87], { zero: true }, [0, 25, 50, 75, 100]],
		[[120, 480], {}, [100, 200, 300, 400, 500]],
		[[-30, 50], { zero: true }, [-40, -20, 0, 20, 40, 60]],
		[[-8, -3], { zero: true }, [-8, -6, -4, -2, 0]],
		// Whole values have no ticks between them.
		[[1, 2], { zero: true }, [0, 1, 2]],
		[[3, 9], { zero: true }, [0, 5, 10]],
		[[0.1, 0.3], { zero: true }, [0, 0.1, 0.2, 0.3]],
		[[0.0012, 0.0034], {}, [0.001, 0.002, 0.003, 0.004]],
		[[1_250_000, 4_800_000], { zero: true }, [0, 2_000_000, 4_000_000, 6_000_000]],
		// All the same, with one or with several.
		[[7], {}, [0, 2, 4, 6, 8]],
		[[-50, -50], {}, [-60, -40, -20, 0]],
		[[0, 0], {}, [0, 1]],
		[[], {}, [0, 1]],
		[[null, null], { zero: true }, [0, 1]],
		// The limits only make room: a value outside of them is still seen.
		[[12, 47], { max: 100, min: 0 }, [0, 25, 50, 75, 100]],
		[[120], { max: 100, min: 0 }, [0, 50, 100, 150]],
		// A limit that is not a number, such as a goal divided by 0, is as if there was none.
		[[1, 2], { max: Number.NaN, min: -Infinity, zero: true }, [0, 1, 2]],
		// Big and close to each other.
		[[1_735_344_000_000_000, 1_735_344_000_000_900], {}, [1_735_344_000_000_000, 1_735_344_000_000_250, 1_735_344_000_000_500, 1_735_344_000_000_750, 1_735_344_000_001_000]],
	]

	for (const [values, options, ticks] of cases) assert.deepEqual(chartScale(values, options), { max: ticks.at(-1), min: ticks[0], ticks }, JSON.stringify([values, options]))
})

test('the axis takes more values than a function takes arguments', () => {
	assert.equal(chartScale(Array.from({ length: 300_000 }, (_, place) => place)).max, 300_000)
})

test('what is not a number is missing', () => {
	for (const value of [null, undefined, '12', Number.NaN, Infinity]) assert.equal(readChartValue(value), null)
	assert.equal(readChartValue(0), 0)
})

test('a missing datum cuts the line, and one alone is a dot', () => {
	const points = [{ x: 0, y: 10 }, { x: 25, y: 20 }, null, { x: 75, y: 40 }, null]

	assert.equal(chartLine(points), 'M0 10L25 20')
	assert.equal(chartDots(points), 'M75 40h0')
	assert.equal(chartArea(points, [100, 100, 100, 100, 100]), 'M0 10L25 20L25 100L0 100Z')
	assert.equal(chartLine([]), '')
})

test('each series goes over the previous ones, and the negative values go down on their own', () => {
	const stacked = stackChart([
		[10, -5, null],
		[20, 8, 4],
		[0.1, -3, 0.2],
	])

	assert.deepEqual(stacked, [
		[[0, 10], [0, -5], null],
		[
			[10, 30],
			[0, 8],
			[0, 4],
		],
		[
			[30, 30.1],
			[-5, -8],
			[4, 4.2],
		],
	])
})

test('what is pointed at is the closest datum', () => {
	const cases: [fraction: number, count: number, hasBands: boolean, place: number][] = [
		[0, 5, false, 0],
		[0.12, 5, false, 0],
		[0.13, 5, false, 1],
		[1, 5, false, 4],
		[0.19, 5, true, 0],
		[0.21, 5, true, 1],
		// On the edge, or a little out.
		[1, 5, true, 4],
		[-0.1, 5, true, 0],
		[0.7, 1, false, 0],
	]

	for (const [fraction, count, hasBands, place] of cases) assert.equal(chartIndexAt(fraction, count, hasBands), place, `${fraction} of ${count}`)
})

test('the labels that are shown never touch, whatever the width of the axis', () => {
	for (const hasBands of [true, false]) {
		for (const text of ['1', 'ene', '12 dic', 'Una categoría muy larga']) {
			for (const count of [1, 2, 3, 5, 7, 12, 30, 365]) {
				const labels = Array.from({ length: count }, () => text)
				const needs = chartLabelNeeds(labels, hasBands)
				const width = chartLabelWidth(text)
				for (let axis = Math.ceil(width); axis < 200; axis += 3) {
					// As the CSS places them: in their point, but always inside of the axis.
					const centers = needs.flatMap((need, place) => {
						if (need === null || need > axis) return []
						const center = hasBands ? (place + 0.5) / count : count === 1 ? 0.5 : place / (count - 1)
						return [Math.min(Math.max(center * axis, width / 2), axis - width / 2)]
					})
					assert.ok(centers.length > 0 && centers.length <= 16)
					for (const [place, center] of centers.slice(1).entries()) assert.ok(center - centers[place]! >= width, `${count} of «${text}» in ${axis}`)
				}
			}
		}
	}
})

test('a sparkline marks the last value that is known', () => {
	assert.deepEqual(readSparkline([1, 3, 2, null], 'line'), { dots: '', last: { x: 66.667, y: 50 }, main: 'M0 100L33.333 0L66.667 50', rest: '' })
	assert.deepEqual(readSparkline([4, 4], 'line').last, { x: 100, y: 50 })
	assert.deepEqual(readSparkline([4], 'line').last, { x: 100, y: 50 })
	assert.equal(readSparkline([], 'line').last, undefined)
	assert.equal(readSparkline([0, 0], 'bar').main, '')

	const { main, rest } = readSparkline([2, -2], 'bar')
	assert.equal(rest, 'M7.5 0h35V50h-35Z')
	assert.equal(main, 'M57.5 100h35V50h-35Z')
})
