/** Without accents or capitals: whoever searches does not write them. */
export const simplify = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

/** Whether a text has all the words of a search, in any order. */
export const matchesText = (text: string, search: string) => {
	const simple = simplify(text)
	return simplify(search)
		.split(/\s+/)
		.every((word) => simple.includes(word))
}

/** The one that Enter chooses: the first that is called so, that starts so, by its name before its keywords, or that has it in its name. The list keeps its order. */
export const bestMatch = <Option extends { keywords?: string; label: string }>(options: readonly Option[], search: string) => {
	const text = simplify(search.trim())
	const isCalled = ({ keywords = '', label }: Option) => [label, ...keywords.split(' ')].some((name) => simplify(name) === text)
	const startsSo = ({ label }: Option) => simplify(label).startsWith(text)
	const hasWord = ({ keywords = '' }: Option) =>
		simplify(keywords)
			.split(' ')
			.some((word) => word.startsWith(text))
	const hasIt = ({ label }: Option) => simplify(label).includes(text)
	return options.find(isCalled) ?? options.find(startsSo) ?? options.find(hasWord) ?? options.find(hasIt) ?? options[0]
}
