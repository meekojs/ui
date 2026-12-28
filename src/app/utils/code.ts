export interface CodeFormat {
	/** How many characters it has. */
	length?: number | undefined
	/** With letters too, always as capitals. */
	letters?: boolean | undefined
}

/** A code that was sent to somebody, from what they wrote or pasted: without the spaces, the dashes or the text around it. */
export const parseCode = (text: string, { length = 6, letters = false }: CodeFormat = {}) =>
	text
		.toUpperCase()
		.replaceAll(letters ? /[^\dA-Z]/g : /\D/g, '')
		.slice(0, length)
