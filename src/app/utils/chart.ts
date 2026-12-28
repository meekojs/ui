/** A place in the plot, in percentages from its top left corner. */
export interface ChartPoint {
	x: number
	y: number
}

export interface ChartScale {
	max: number
	min: number
	/** From `min` to `max`. */
	ticks: number[]
}

/** Without the tail of a division, that would only make what is sent longer. */
const round = (value: number) => Math.round(value * 1000) / 1000

/** What is not a number is a datum that is missing, and not a zero. */
export const readChartValue = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

const isKnown = (value: null | number): value is number => value !== null

/** The spaces between the ticks: about four, or up to six with these steps. */
const SPACES = 4

const STEPS = [1, 2, 2.5, 5, 10]

/**
 * An axis from a round number to another one, with all the values inside. `zero` is for what is read by its size, such as a
 * bar, which would lie if it started anywhere else. Whole values do not get ticks between them: there is no half order.
 */
export const chartScale = (values: readonly (null | number)[], { max, min, zero = false }: { max?: number | undefined; min?: number | undefined; zero?: boolean } = {}): ChartScale => {
	const known = [...values, readChartValue(min), readChartValue(max)].filter(isKnown)
	// Not with a spread: there can be more values than arguments.
	let low = known.reduce((least, value) => Math.min(least, value), zero ? 0 : Infinity)
	let high = known.reduce((most, value) => Math.max(most, value), zero ? 0 : -Infinity)
	if (low > high) [low, high] = [0, 1]
	// All the same: without the zero there would be no space for them.
	if (low === high) [low, high] = low === 0 ? [0, 1] : [Math.min(low, 0), Math.max(high, 0)]

	const isWhole = known.every(Number.isInteger)
	const rough = (high - low) / SPACES
	const power = 10 ** Math.floor(Math.log10(rough))
	const steps = STEPS.map((step) => step * power).filter((step) => !isWhole || Number.isInteger(step))
	// The bit is for 0.1 + 0.2, which is over 0.3.
	const step = steps.find((candidate) => candidate >= rough * (1 - 1e-9)) ?? 1
	const first = Math.floor(low / step + 1e-9)
	const last = Math.ceil(high / step - 1e-9)
	// One more than those of the step, for that of 2.5. The browser does not write more than 100.
	const decimals = Math.min(Math.max(1 - Math.floor(Math.log10(step)), 0), 100)
	// Adding 0 takes away the sign of -0.
	const ticks = Array.from({ length: last - first + 1 }, (_, place) => Number(((first + place) * step).toFixed(decimals)) + 0)
	return { max: ticks.at(-1)!, min: ticks[0]!, ticks }
}

/** Where a value is in its axis, in percentages from its start. */
export const chartPlace = (value: number, { max, min }: Pick<ChartScale, 'max' | 'min'>) => round(((value - min) / (max - min)) * 100)

/** The axis goes up, and the places of the page go down. */
export const chartFromTop = (place: number) => round(100 - place)

/** Where a datum is among the others: the points go from side to side, and the bars are each one in the middle of its band. */
export const chartCenter = (place: number, count: number, hasBands: boolean) => {
	if (hasBands) return round(((place + 0.5) / count) * 100)
	return count === 1 ? 50 : round((place / (count - 1)) * 100)
}

/** Which datum is the closest one to what is pointed at, from 0 to 1. */
export const chartIndexAt = (fraction: number, count: number, hasBands: boolean) => {
	const place = hasBands ? Math.floor(fraction * count) : Math.round(fraction * (count - 1))
	return Math.min(Math.max(place, 0), count - 1)
}

export type ChartSpan = readonly [from: number, to: number]

/** From where to where each value goes, over those of the previous series. The negative ones go down on their own. */
export const stackChart = (series: readonly (readonly (null | number)[])[]): (ChartSpan | null)[][] => {
	const up: number[] = []
	const down: number[] = []
	return series.map((values) =>
		values.map((value, place) => {
			if (value === null) return null
			const pile = value < 0 ? down : up
			const from = pile[place] ?? 0
			// Added one by one, 0.1 and 0.2 are 0.30000000000000004.
			pile[place] = Number((from + value).toPrecision(12))
			return [from, pile[place]!] as const
		}),
	)
}

/** The points that go together: one that is missing cuts them. */
const runsOf = <P>(points: readonly (null | P)[]) => {
	const runs: P[][] = []
	let isCut = true
	for (const point of points) {
		if (point !== null) {
			if (isCut) runs.push([])
			runs.at(-1)!.push(point)
		}
		isCut = point === null
	}
	return runs
}

const through = (points: readonly ChartPoint[]) => points.map(({ x, y }) => `${x} ${y}`).join('L')

/** The line, cut where a datum is missing. */
export const chartLine = (points: readonly (ChartPoint | null)[]) =>
	runsOf(points)
		.filter((run) => run.length > 1)
		.map((run) => `M${through(run)}`)
		.join('')

/** Those with nobody beside them, that a line would not show. They have no length: what is seen is the round end of the stroke. */
export const chartDots = (points: readonly (ChartPoint | null)[]) =>
	runsOf(points)
		.filter((run) => run.length === 1)
		.map(([point]) => `M${point!.x} ${point!.y}h0`)
		.join('')

/** What is between a line and what it is on: the zero, or the previous series. */
export const chartArea = (tops: readonly (ChartPoint | null)[], floors: readonly number[]) =>
	runsOf(tops.map((top, place) => top && { floor: { x: top.x, y: floors[place]! }, top }))
		.filter((run) => run.length > 1)
		.map((run) => `M${through(run.map(({ top }) => top))}L${through(run.map(({ floor }) => floor).reverse())}Z`)
		.join('')

/** About what a character takes, in `em`. More than most of them, so two labels never touch. */
const CHARACTER = 0.6

/** The widest that a label is, in `em`. The rest is cut. */
export const CHART_LABEL_WIDTH = 10

const LABEL_GAP = 1

/** More would be too many however wide it is. */
const MOST_LABELS = 16

export const chartLabelWidth = (text: string) => round(Math.min(text.length * CHARACTER, CHART_LABEL_WIDTH))

/**
 * How wide the axis has to be, in `em`, for each label to be shown, and `null` for those that never are. There is one of
 * each 1, 2, 4…, so those that are seen with less room are also seen with more, and CSS does it alone.
 */
export const chartLabelNeeds = (labels: readonly string[], hasBands: boolean): (null | number)[] => {
	const count = labels.length
	const width = labels.reduce((most, label) => Math.max(most, chartLabelWidth(label)), 0)
	let least = 1
	while (count / least > MOST_LABELS) least *= 2

	return labels.map((_, place) => {
		if (place % least) return null
		if (place === 0) return 0
		let step = least
		while (place % (step * 2) === 0) step *= 2
		// The first and the last ones move inside of the axis, up to half of their width.
		const room = width + LABEL_GAP
		const edge = width * 1.5 + LABEL_GAP
		const slots = hasBands ? Math.max((count * room) / step, (count * edge) / (step + 0.5)) : ((count - 1) * edge) / step
		return round(Math.max(slots, room + width))
	})
}

export interface Sparkline {
	dots: string
	/** The last one that is known, which is the one that is marked. */
	last: ChartPoint | undefined
	/** The line, or the last bar. */
	main: string
	/** The other bars. */
	rest: string
}

/** How much of its band a bar takes. */
const BAR_SHARE = 0.7

export const readSparkline = (values: readonly (null | number)[], type: 'bar' | 'line'): Sparkline => {
	const known = values.map(readChartValue)
	const zero = type === 'bar' ? [0] : []
	const all = [...known.filter(isKnown), ...zero]
	const ends = { max: all.reduce((most, value) => Math.max(most, value), -Infinity), min: all.reduce((least, value) => Math.min(least, value), Infinity) }
	// All the same is a line in the middle.
	const heightOf = (value: number) => (ends.max === ends.min ? 50 : chartFromTop(chartPlace(value, ends)))
	const lastPlace = known.reduce<number>((last, value, place) => (value === null ? last : place), -1)

	if (type === 'bar') {
		const band = 100 / known.length
		const width = round(band * BAR_SHARE)
		const bars = known.map((value, place) => {
			if (!value) return ''
			const x = round(place * band + (band - width) / 2)
			return `M${x} ${heightOf(value)}h${width}V${heightOf(0)}h${-width}Z`
		})
		return { dots: '', last: undefined, main: bars[lastPlace] ?? '', rest: bars.filter((_, place) => place !== lastPlace).join('') }
	}

	const points = known.map((value, place) => (value === null ? null : { x: known.length === 1 ? 100 : chartCenter(place, known.length, false), y: heightOf(value) }))
	return { dots: chartDots(points), last: points[lastPlace] ?? undefined, main: chartLine(points), rest: '' }
}
