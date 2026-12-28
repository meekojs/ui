/** One of the six colors of a series: `--color-series-1` and so on. */
export type UIChartColor = 1 | 2 | 3 | 4 | 5 | 6

/** One of `UIChart`: a property of its rows that is a number. What is not one is a datum that is missing. */
export interface UIChartSeries<T extends object> {
	/** By default, that of its place. Give it when others can be hidden, so each one keeps its own. */
	color?: UIChartColor
	/** Its text beside the point and in the table, when it is not that of the axis: with its decimals, its currency. */
	format?: (value: number) => string
	key: Extract<keyof T, string>
	label: string
}

export type UIChartType = 'area' | 'bar' | 'line'
