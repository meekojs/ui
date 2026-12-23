/** A piece of a text: `code` between backticks, or plain. */
export interface TextPiece {
	readonly text: string
	readonly code: boolean
}

/** The pieces of a line of the JSDoc, whose only Markdown is the code between backticks and the emphasis, left out. */
export const textPieces = (line: string): readonly TextPiece[] =>
	line
		.split('`')
		.map((text, index) => ({ text: index % 2 ? text : text.replaceAll('**', ''), code: index % 2 === 1 }))
		.filter(({ text }) => text)
