// Migration to plain CSS (design/css-puro.md): the CSS that Tailwind gives to some classes with the theme of UI, to
// write the sheet of a component from its recipe without translating by heart.
//
//   node scripts/migration/css-of.mjs "flex min-w-0 not-disabled:hover:bg-tone-4"
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'

const require = createRequire(import.meta.url)
const base = fileURLToPath(new URL('../../src/app/styles/', import.meta.url))
const compiler = await compile("@import 'tailwindcss/theme.css' layer(theme);\n@import './theme.css';\n@tailwind utilities;", {
	base,
	loadStylesheet: async (id, from) => {
		const path = id.startsWith('tailwindcss') ? require.resolve(id) : resolve(from, id)
		return { path, base: dirname(path), content: await readFile(path, 'utf8') }
	},
})
const spaces = new Set((await readFile(resolve(base, 'tokens.css'), 'utf8')).match(/--ui-space-[\d-]+(?=:)/g))
const css = compiler.build(process.argv.slice(2).join(' ').split(/\s+/))
console.log(
	css
		.replace(/^\/\*![^\n]*\n/, '')
		.replace(/@layer (?:theme|properties)[^{]*\{[\s\S]*?\n\}\n?/g, '')
		.replace(/@layer properties;\n/, '')
		.replace(/@property [^{]*\{[^}]*\}\n?/g, '')
		.replace(/calc\(var\(--ui-space-1\) \* (\d+(?:\.\d+)?)\)/g, (value, count) => {
			const token = `--ui-space-${count.replace('.', '-')}`
			return spaces.has(token) ? `var(${token})` : value
		})
		.trim(),
)
