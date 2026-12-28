import type { UIDiffCell, UIDiffChunk, UIDiffKind, UIDiffLine, UIDiffPart, UIDiffView } from '../types/diff'
/** Over this, a text is not compared: painting it would freeze the page. */
export const MAX_DIFF_LINES = 5000

export const MAX_DIFF_LENGTH = 1_000_000

/** With more changes than these, what is between the equal ends is taken as removed and added: looking for more costs too much. */
const MAX_LINE_EDITS = 2000

const MAX_WORD_EDITS = 200

const MAX_WORD_TOKENS = 1000

/** In the whole text. From there on the lines are compared, and not their words. */
const MAX_MARKED_LENGTH = 200_000

/** With less than this in common, two lines are not the same one changed, and no word of them is marked. */
const MIN_COMMON_SHARE = 0.3

/** Fewer equal lines than these are not worth a button. */
const MIN_HIDDEN_LINES = 4

const TOKENS = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu

/** The lines of a text, whatever its line breaks. The last break does not start another line. */
export const splitLines = (text: string) => {
	const lines = text.replace(/\r\n?/g, '\n').split('\n')
	if (lines.at(-1) === '') lines.pop()
	return lines
}

/** Myers' algorithm: the shortest way from one to the other, or nothing if it takes more than `maxEdits`. */
const shortestEdit = (a: readonly string[], b: readonly string[], maxEdits: number): UIDiffKind[] | undefined => {
	const max = Math.min(a.length + b.length, maxEdits)
	const offset = max + 1
	const furthest = new Int32Array(2 * max + 3)
	const trace: Int32Array[] = []

	const backtrack = (edits: number) => {
		const kinds: UIDiffKind[] = []
		let x = a.length
		let y = b.length
		for (let step = edits; step > 0; step--) {
			const before = trace[step]!
			const at = (k: number) => before[k + step + 1]!
			const k = x - y
			const isAdded = k === -step || (k !== step && at(k - 1) < at(k + 1))
			const previousK = isAdded ? k + 1 : k - 1
			const previousX = at(previousK)
			const startX = isAdded ? previousX : previousX + 1
			for (; x > startX; x--, y--) kinds.push('same')
			kinds.push(isAdded ? 'added' : 'removed')
			x = previousX
			y = previousX - previousK
		}
		for (; x > 0; x--) kinds.push('same')
		return kinds.reverse()
	}

	for (let step = 0; step <= max; step++) {
		trace.push(furthest.slice(offset - step - 1, offset + step + 2))
		for (let k = -step; k <= step; k += 2) {
			const isAdded = k === -step || (k !== step && furthest[offset + k - 1]! < furthest[offset + k + 1]!)
			let x = isAdded ? furthest[offset + k + 1]! : furthest[offset + k - 1]! + 1
			let y = x - k
			while (x < a.length && y < b.length && a[x] === b[y]) {
				x++
				y++
			}
			furthest[offset + k] = x
			if (x >= a.length && y >= b.length) return backtrack(step)
		}
	}
	return undefined
}

const compare = (a: readonly string[], b: readonly string[], maxEdits: number): UIDiffKind[] => {
	let start = 0
	while (start < a.length && start < b.length && a[start] === b[start]) start++
	let endA = a.length
	let endB = b.length
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
		endA--
		endB--
	}
	const middle = shortestEdit(a.slice(start, endA), b.slice(start, endB), maxEdits) ?? [...Array<UIDiffKind>(endA - start).fill('removed'), ...Array<UIDiffKind>(endB - start).fill('added')]
	return [...Array<UIDiffKind>(start).fill('same'), ...middle, ...Array<UIDiffKind>(a.length - endA).fill('same')]
}

/** The same text in pieces: neighbors with the same mark are one. */
const toParts = (tokens: readonly string[], changed: readonly boolean[]) => {
	const parts: UIDiffPart[] = []
	for (const [place, text] of tokens.entries()) {
		const last = parts.at(-1)
		if (last && last.changed === changed[place]) last.text += text
		else parts.push({ changed: changed[place]!, text })
	}
	return parts
}

const markWords = (removed: UIDiffLine, added: UIDiffLine) => {
	const before: readonly string[] = removed.parts[0]?.text.match(TOKENS) ?? []
	const after: readonly string[] = added.parts[0]?.text.match(TOKENS) ?? []
	if (before.length + after.length > MAX_WORD_TOKENS) return
	const changedBefore: boolean[] = []
	const changedAfter: boolean[] = []
	let common = 0
	for (const kind of compare(before, after, MAX_WORD_EDITS)) {
		if (kind === 'same') {
			common += before[changedBefore.length]!.trim().length
			changedBefore.push(false)
			changedAfter.push(false)
		} else if (kind === 'removed') changedBefore.push(true)
		else changedAfter.push(true)
	}
	const length = Math.max(before.join('').replace(/\s/g, '').length, after.join('').replace(/\s/g, '').length)
	if (common < length * MIN_COMMON_SHARE) return
	removed.parts = toParts(before, changedBefore)
	added.parts = toParts(after, changedAfter)
}

/** The lines of both texts in the order they are read: in each change, what is removed goes before what is added. */
const toLines = (before: readonly string[], after: readonly string[]) => {
	const lines: UIDiffLine[] = []
	let removed: UIDiffLine[] = []
	let added: UIDiffLine[] = []
	let beforeNumber = 0
	let afterNumber = 0
	let marked = 0
	const line = (kind: UIDiffKind, text: string): UIDiffLine => ({ kind, parts: [{ changed: false, text }] })

	const closeChange = () => {
		for (let place = 0; place < Math.min(removed.length, added.length); place++) {
			marked += removed[place]!.parts[0]!.text.length + added[place]!.parts[0]!.text.length
			if (marked > MAX_MARKED_LENGTH) break
			markWords(removed[place]!, added[place]!)
		}
		lines.push(...removed, ...added)
		removed = []
		added = []
	}

	for (const kind of compare(before, after, MAX_LINE_EDITS)) {
		if (kind === 'removed') removed.push({ ...line(kind, before[beforeNumber]!), before: ++beforeNumber })
		else if (kind === 'added') added.push({ ...line(kind, after[afterNumber]!), after: ++afterNumber })
		else {
			closeChange()
			lines.push({ ...line(kind, after[afterNumber]!), after: ++afterNumber, before: ++beforeNumber })
		}
	}
	closeChange()
	return lines
}

/** An equal line is also painted beside itself in the split view. */
const toCells = (lines: readonly UIDiffLine[], view: UIDiffView) => {
	const cells: UIDiffCell[] = []
	let removed = 0
	let added = 0
	for (const line of lines) {
		if (line.kind === 'removed') cells.push({ copy: false, line, number: line.before!, row: ++removed, side: 'before' })
		else if (line.kind === 'added') cells.push({ copy: false, line, number: line.after!, row: ++added, side: 'after' })
		else {
			const row = Math.max(removed, added) + 1
			removed = added = row
			if (view === 'split') cells.push({ copy: true, line, number: line.before!, row, side: 'before' })
			cells.push({ copy: false, line, number: line.after!, row, side: 'after' })
		}
	}
	return cells
}

/**
 * What changes between two texts, in chunks: the changes with `context` lines around, and the longer equal stretches,
 * which are out of sight. Empty if nothing changes, and nothing if a text is too long to compare.
 */
export const diffTexts = (before: string, after: string, { context = 3, view = 'unified' }: { context?: number; view?: UIDiffView } = {}): UIDiffChunk[] | undefined => {
	if (Math.max(before.length, after.length) > MAX_DIFF_LENGTH) return undefined
	const beforeLines = splitLines(before)
	const afterLines = splitLines(after)
	if (Math.max(beforeLines.length, afterLines.length) > MAX_DIFF_LINES) return undefined
	const lines = toLines(beforeLines, afterLines)

	const isNear = lines.map(() => false)
	for (const [place, line] of lines.entries()) {
		if (line.kind !== 'same') isNear.fill(true, Math.max(0, place - context), place + context + 1)
	}
	if (!isNear.includes(true)) return []

	const chunks: UIDiffChunk[] = []
	let start = 0
	const push = (end: number, hidden: number) => {
		if (end > start) chunks.push({ cells: toCells(lines.slice(start, end), view), hidden })
		start = end
	}
	for (let place = 0; place < lines.length;) {
		let end = place
		while (end < lines.length && !isNear[end]) end++
		if (end - place >= MIN_HIDDEN_LINES) {
			push(place, 0)
			push(end, end - place)
		}
		place = end + 1
	}
	push(lines.length, 0)
	return chunks
}
