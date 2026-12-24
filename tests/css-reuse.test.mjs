// Two components do not repeat the same look: what they share is a piece of styles/shared/, or a component of
// components/shared/. A few equal declarations are chance (a transition, a flex row), so a repeated block is one that is
// both long and most of the shorter rule.
import assert from 'node:assert/strict'
import test from 'node:test'

import { parseCss, walkCss } from './helpers/css-rules.mjs'
import { isRule, shared, sheets } from './helpers/css-sources.mjs'

const minimumDeclarations = 8
const minimumShare = 0.7

/** The rules of a sheet with their declarations as text; one inside an at-rule or another rule counts on its own. */
const rulesOf = ({ path, tree }) => [...walkCss(tree)].filter(({ block, parents }) => isRule(block) && !parents.some(({ prelude }) => prelude.startsWith('@keyframes'))).map(({ block }) => ({ path, selector: block.prelude, declarations: new Set(block.declarations.map(([property, value]) => `${property}: ${value?.replace(/\s+/g, ' ')}`)) }))

/** The pairs of rules of different sheets that repeat a block. */
function repeated(sources) {
	const rules = sources.flatMap(rulesOf).filter(({ declarations }) => declarations.size >= minimumDeclarations)
	return rules.flatMap((rule, index) =>
		rules.slice(index + 1).flatMap((other) => {
			if (rule.path === other.path) return []
			const count = [...rule.declarations].filter((declaration) => other.declarations.has(declaration)).length
			if (count < minimumDeclarations || count / Math.min(rule.declarations.size, other.declarations.size) < minimumShare) return []
			return [`${rule.selector} (${rule.path}) and ${other.selector} (${other.path}) share ${count} declarations`]
		}),
	)
}

test('two sheets do not repeat a block of declarations: it is a piece of styles/shared/', () => {
	assert.deepEqual(repeated([...sheets, ...shared]), [])
})

test('a repeated block is found, also inside a media query, and a few equal declarations are not one', () => {
	const block = (count) => Array.from({ length: count }, (_, index) => `--a${index}: 1;`).join('')
	const source = (path, css) => ({ path, tree: parseCss(css) })
	const cases = [
		['the whole rule', `.a { ${block(8)} }`, `.b { ${block(8)} }`, 1],
		['one inside an at-rule', `.a { ${block(8)} }`, `@media print { .b { ${block(9)} } }`, 1],
		['a short one', `.a { ${block(7)} }`, `.b { ${block(7)} }`, 0],
		['a small part of both', `.a { ${block(8)} x: 1; y: 1; z: 1; w: 1 }`, `.b { ${block(8)} p: 1; q: 1; r: 1; s: 1 }`, 0],
	]
	for (const [name, one, other, expected] of cases) assert.equal(repeated([source('a.css', one), source('b.css', other)]).length, expected, name)
})
