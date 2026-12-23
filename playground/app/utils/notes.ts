/** A piece of a text: code between backticks, strong between double asterisks, or plain. */
export interface TextPiece {
	readonly text: string
	readonly kind: 'code' | 'strong' | 'text'
}

/** The pieces of a paragraph of the JSDoc, with the only two marks of Markdown that it uses. */
export const textPieces = (paragraph: string): readonly TextPiece[] =>
	paragraph
		.split(/(`[^`]+`|\*\*[^*]+\*\*)/)
		.filter(Boolean)
		.map((text) => (text.startsWith('`') ? { text: text.slice(1, -1), kind: 'code' } : text.startsWith('**') ? { text: text.slice(2, -2), kind: 'strong' } : { text, kind: 'text' }))
