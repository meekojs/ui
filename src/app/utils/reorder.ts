/** The same ones, with one of them in another place. */
export const moveItem = <T>(items: readonly T[], from: number, to: number): T[] => {
	const rest = items.filter((_, place) => place !== from)
	return [...rest.slice(0, to), ...items.slice(from, from + 1), ...rest.slice(to)]
}

/** Where a row that is dragged this far goes, by how tall each one is: it takes the place of another once it is over half of it. */
export const placeAt = (sizes: readonly number[], from: number, distance: number) => {
	const step = Math.sign(distance)
	let to = from
	let left = Math.abs(distance)
	while (step !== 0) {
		const size = sizes[to + step]
		if (size === undefined || left < size / 2) break
		left -= size
		to += step
	}
	return to
}
