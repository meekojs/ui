/** What happened to a line of `UIDiff`. */
export type UIDiffKind = 'added' | 'removed' | 'same'

/** A piece of a line: the words that changed are marked inside it. */
export interface UIDiffPart {
	changed: boolean
	text: string
}

export interface UIDiffLine {
	/** Its number in each text, if it is in it. */
	after?: number
	before?: number
	kind: UIDiffKind
	parts: readonly UIDiffPart[]
}

/** A line in its place: unified, one after another; split, `side` is its column and `row` its row. */
export interface UIDiffCell {
	/** The second time an equal line is painted, to be seen beside itself. */
	copy: boolean
	line: UIDiffLine
	number: number
	row: number
	side: 'after' | 'before'
}

export interface UIDiffChunk {
	cells: readonly UIDiffCell[]
	/** How many equal lines it keeps out of sight, or 0 if it is in sight. */
	hidden: number
}

export type UIDiffView = 'split' | 'unified'
