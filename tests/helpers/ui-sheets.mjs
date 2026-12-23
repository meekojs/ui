// Reads the plain CSS of the components, so that a test can check what a class of the HTML paints.
import { readFile } from 'node:fs/promises'

import { parseCss, selectorsOf, walkCss } from './css-rules.mjs'

const app = new URL('../../src/app/', import.meta.url)

/**
 * The style rules of a sheet of src/app, with the nesting resolved: each `selector` is written in full, with the
 * `layer`, the `media` query and the `keyframes` that hold it.
 */
export async function sheetRules(path) {
	const tree = parseCss(await readFile(new URL(path, app), 'utf8'))
	const full = (parents, prelude) => [...parents, { prelude }].filter((block) => !block.prelude.startsWith('@')).reduce((outer, block) => selectorsOf(block.prelude).flatMap((selector) => (outer.length ? outer.map((parent) => (selector.includes('&') ? selector.replaceAll('&', parent) : `${parent} ${selector}`)) : [selector])), [])
	return [...walkCss(tree)]
		.filter(({ block }) => !block.prelude.startsWith('@'))
		.flatMap(({ block, parents }) => {
			const at = (rule) => parents.find(({ prelude }) => prelude.startsWith(rule))?.prelude.slice(rule.length + 1)
			return full(parents, block.prelude).map((selector) => ({ selector, layer: at('@layer'), media: at('@media'), keyframes: at('@keyframes'), declarations: Object.fromEntries(block.declarations) }))
		})
}

/** The declarations of a selector outside any media query, merged in the order of the sheet. */
export function styleOf(rules, selector) {
	const found = rules.filter((rule) => rule.selector === selector && !rule.media)
	if (!found.length) throw new Error(`No rule ${selector}`)
	return Object.assign({}, ...found.map((rule) => rule.declarations))
}

/** Whether every rule is in a layer of `ui`, so that a utility or an unlayered rule of the app wins over it. */
export const underApp = (rules) => rules.length > 0 && rules.every((rule) => rule.keyframes || rule.layer?.startsWith('ui.'))

/** The declarations of a selector inside the media query `media`, such as `(width < 54rem)`, merged. */
export function styleAt(rules, media, selector) {
	const found = rules.filter((rule) => rule.selector === selector && rule.media === media)
	if (!found.length) throw new Error(`No rule ${selector} in ${media}`)
	return Object.assign({}, ...found.map((rule) => rule.declarations))
}
