/** The CSS without its comments. */
export const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/** Splits by the separator that is outside parentheses, brackets and quotes. */
function split(text, separator) {
	const parts = ['']
	let depth = 0
	let quote = ''
	for (const char of text) {
		if (quote) quote = char === quote ? '' : quote
		else if (char === '"' || char === "'") quote = char
		else if (char === '(' || char === '[') depth++
		else if (char === ')' || char === ']') depth--
		if (char === separator && !depth && !quote) parts.push('')
		else parts[parts.length - 1] += char
	}
	return parts.map((part) => part.trim()).filter(Boolean)
}

/** The selectors of a list, `.a, .b:is(.c, .d)`, one by one. */
export const selectorsOf = (prelude) => split(prelude, ',')

/**
 * The blocks of a sheet, as a tree: `prelude` is what goes before its `{`, `declarations` are `[property, value]`, and
 * `children`, the blocks inside. A statement such as `@import …;` is a declaration of the root without a value. Enough
 * for the sheets of the package; it is no parser of CSS.
 */
export function parseCss(css) {
	const root = { prelude: '', declarations: [], children: [] }
	const stack = [root]
	let text = ''
	let quote = ''
	let depth = 0
	const flush = () => {
		const statement = text.trim()
		text = ''
		if (!statement) return
		const colon = statement.startsWith('@') ? -1 : statement.indexOf(':')
		stack.at(-1).declarations.push(colon < 0 ? [statement, undefined] : [statement.slice(0, colon).trim(), statement.slice(colon + 1).trim()])
	}
	for (const char of withoutComments(css)) {
		if (quote) quote = char === quote ? '' : quote
		else if (char === '"' || char === "'") quote = char
		else if (char === '(') depth++
		else if (char === ')') depth--
		if (quote || depth || !'{};'.includes(char)) text += char
		else if (char === ';') flush()
		else if (char === '{') {
			const block = { prelude: text.trim().replace(/\s+/g, ' '), declarations: [], children: [] }
			text = ''
			stack.at(-1).children.push(block)
			stack.push(block)
		} else {
			flush()
			stack.pop()
		}
	}
	flush()
	return root
}

/** Every block of a tree with those that hold it, from the outside in. */
export function* walkCss(block, parents = []) {
	for (const child of block.children) {
		yield { block: child, parents }
		yield* walkCss(child, [...parents, child])
	}
}
