// By graphemes: a code point would split an emoji or drop the accent of a decomposed letter.
const graphemes = new Intl.Segmenter()

const TONES = 6

const words = (name: string) => name.normalize('NFC').trim().split(/\s+/).filter(Boolean)

/** Without what goes around it, such as a parenthesis. */
const firstLetter = (word: string) => (graphemes.segment(word.replace(/^\p{P}+(?=.)/u, '')).containing(0)?.segment ?? '').toUpperCase()

/** The first letter of the first word and of the last one. */
export const avatarInitials = (name: string) => {
	const [first, ...others] = words(name)
	if (first === undefined) return ''
	const last = others.at(-1)
	return firstLetter(first) + (last === undefined ? '' : firstLetter(last))
}

/** From 0 to 5, always the same for a person, however their name is written. */
export const avatarTone = (name: string) => {
	let hash = 0
	for (const character of words(name).join(' ').toLowerCase()) hash = (Math.imul(hash, 31) + character.codePointAt(0)!) >>> 0
	return hash % TONES
}
