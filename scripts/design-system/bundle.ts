import { globSync, readFileSync } from 'node:fs'

import { root } from '../generate/files.ts'

/* bundle.css: the sheet of the built playground, with only what is of the package. */

const blockAt = (css: string, start: number): [start: number, end: number] => {
	let depth = 0
	for (let place = css.indexOf('{', start); place < css.length; place++) {
		if (css[place] === '{') depth++
		else if (css[place] === '}' && --depth === 0) return [start, place + 1]
	}
	throw new Error('A block of the built sheet does not end')
}

const layer = (css: string, name: string): [start: number, end: number] => {
	const start = css.indexOf(`@layer ${name}{`)
	if (start === -1) throw new Error(`The built sheet has no layer ${name}`)
	return blockAt(css, start)
}

const SCHEME = 'color-scheme:light dark;'

export function bundleCss(version: string): string {
	const [file] = globSync('playground/.meeko/output/client/assets/entry-client-*.css', { cwd: root })
	if (!file) throw new Error('The playground is not built: run `bun run playground:build`')
	// The design system declares the font by itself, with its own files.
	let css = readFileSync(`${root}/${file}`, 'utf8').replaceAll(/@font-face\{[^}]*\}/g, '')
	const [labStart, labEnd] = layer(css, 'lab')
	css = css.slice(0, labStart) + css.slice(labEnd)
	const [start, end] = layer(css, 'ui.tokens')
	const tokens = css.slice(css.indexOf('{', start) + 1, end - 1)
	if (!tokens.includes(SCHEME)) throw new Error('The tokens no longer say their color-scheme')
	/*
	 * The tokens go last and out of their layer, to win over the fixed values that the design system writes from
	 * tokens.json: those of `light-dark()` are the ones that `variant="inverted"` can turn around. The scheme stays in the
	 * layer, or it would win over that of `data-theme`.
	 */
	const bundle = `/* @meekojs/ui ${version}, compiled by \`meeko build\` in playground/. */\n${css.slice(0, start)}@layer ui.tokens{:root{${SCHEME}}}${css.slice(end)}\n/* Tokens of @layer ui.tokens, out of their layer so light-dark() wins over tokens.css: variant="inverted" needs it. */\n${tokens.replace(SCHEME, '')}\n`
	const left = /lab-|<\/style|url\(\//.exec(bundle)
	if (left) throw new Error(`Something of the playground is left in the sheet: ${bundle.slice(left.index, left.index + 80)}`)
	return bundle
}
