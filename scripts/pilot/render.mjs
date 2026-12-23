// Pilot (not for main): renders the UICard of main (Tailwind) and the one of this branch (plain CSS) with the same props.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'

import { renderComponent } from '../../tests/helpers/render-ssr.mjs'

export const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const git = (file) => execFileSync('git', ['show', `origin/main:${file}`], { cwd: root, encoding: 'utf8' })
export const oldSource = git('src/app/components/Card/Index.meeko')
export const newSource = readFileSync(resolve(root, 'src/app/components/Card/Index.meeko'), 'utf8')
/** The rules of the new card: its <style> block. */
export const cardCss = newSource.match(/\n<style>([\s\S]*)<\/style>/)[1]

/** The html of `template` with <Card> as the card of main and as the one of this branch. */
export async function renderBoth(template, options = {}) {
	const folder = resolve(root, 'src/app/components/PilotOldCard')
	const cleanups = []
	const context = { after: (task) => cleanups.push(task) }
	mkdirSync(folder, { recursive: true })
	try {
		writeFileSync(resolve(folder, 'Index.meeko'), oldSource.replaceAll("'./theme'", "'../Card/theme'").replaceAll("'./types'", "'../Card/types'"))
		const html = {}
		for (const [key, name] of [
			['tailwind', 'PilotOldCard'],
			['css', 'Card'],
		])
			html[key] = await renderComponent(context, name, template.replaceAll('<Card', '<Component').replaceAll('</Card', '</Component'), options)
		return html
	} finally {
		rmSync(folder, { recursive: true, force: true })
		for (const task of cleanups) await task()
	}
}

/** Every class of some html. */
export const classesOf = (html) => [...new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap(([, value]) => value.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&quot;', '"').replaceAll('&#39;', "'").split(' ')).filter(Boolean))]

/** The sheet that an app would get: Tailwind, UI and the utilities of `classes`. */
export async function sheet(classes) {
	const base = resolve(root, 'src/app/styles')
	const compiler = await compile(`@import 'tailwindcss';\n@import '${resolve(base, 'main.css').replaceAll('\\', '/')}';\n@import '${resolve(base, 'base.css').replaceAll('\\', '/')}';`, {
		base,
		loadStylesheet: async (id, from) => {
			const path = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : resolve(from, id)
			return { path, base: dirname(path), content: await readFile(path, 'utf8') }
		},
	})
	return compiler.build(classes)
}
