// Pilot (not for main): the time that each card takes to render on the server, in alternate rounds.
import { createRoot, provide } from '@meekojs/meeko'
import { compile } from '@meekojs/meeko/compiler'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { importMeeko, meekoUrl } from '../meeko-package.mjs'
import { newSource, oldSource, root } from './render.mjs'

const { routeKey } = await importMeeko('app/runtime/navigation.js')
const folder = resolve(root, '.meeko/pilot/speed')
mkdirSync(folder, { recursive: true })
const dist = (path) => pathToFileURL(resolve(root, 'dist/app', path)).href
const write = (name, source) => {
	const code = compile(source, `${folder}/${name}.meeko`)
		.code.replaceAll('from "@meekojs/meeko/internal"', `from ${JSON.stringify(meekoUrl('internal.js'))}`)
		.replaceAll('from "@meekojs/meeko"', `from ${JSON.stringify(meekoUrl('index.js'))}`)
		.replace(/from ["']\.\.\/\.\.\/([^"']+)["']/g, (_, path) => `from "${dist(`${path}.js`)}"`)
		.replace(/from ["']\.\/theme["']/g, `from "${dist('components/Card/theme.js')}"`)
		.replace(/from ["']\.\/(\w+)\.meeko["']/g, 'from "./$1.ts"')
	writeFileSync(`${folder}/${name}.ts`, code)
}
const withId = (source) => source.replace('<script lang="ts">', '<script lang="ts">\nimport { useId } from "@meekojs/meeko"')
const variants = ['surface', 'outline', 'soft', 'subtle', 'solid', 'glass']
const colors = ['primary', 'neutral', 'danger']
const cards = (extra) => Array.from({ length: 90 }, (_, i) => `<Card title="T${i}" description="D" variant="${variants[i % 6]}" color="${colors[i % 3]}"${extra(i)}><p>x</p></Card>`).join('')
const pages = {}
for (const [name, source] of [
	['Tailwind', oldSource],
	['Css', newSource],
]) {
	write(name, withId(source))
	for (const [kind, extra] of [
		['plain', () => ''],
		['with class and ui', (i) => ` class="mt-${i % 9} p-${i % 5}" bind:ui="{ title: 'text-sm', body: 'p-${i % 7}' }"`],
	]) {
		const file = `Page${name}${kind.length}`
		write(file, `<script lang="ts">import * as Card from "./${name}.meeko"</script><template>${cards(extra)}</template>`)
		;(pages[kind] ??= {})[name] = await import(pathToFileURL(`${folder}/${file}.ts`).href)
	}
}
const render = (page) =>
	createRoot(() => {
		provide(routeKey, {})
		return page.renderToString({})
	})
const median = (list) => list.toSorted((a, b) => a - b)[list.length >> 1]
for (const [kind, both] of Object.entries(pages)) {
	const first = {},
		times = { Tailwind: [], Css: [] },
		bytes = {}
	for (const name of ['Tailwind', 'Css']) {
		const start = performance.now()
		bytes[name] = render(both[name]).length
		first[name] = performance.now() - start
	}
	for (let round = 0; round < 400; round++)
		for (const name of round % 2 ? ['Tailwind', 'Css'] : ['Css', 'Tailwind']) {
			const start = performance.now()
			render(both[name])
			const time = performance.now() - start
			if (round >= 100) times[name].push(time)
		}
	const per = (name) => `${((median(times[name]) / 90) * 1000).toFixed(1)} us per card (first page ${first[name].toFixed(1)} ms), ${(bytes[name] / 90).toFixed(0)} bytes of html per card`
	console.log(`${kind}\n  Tailwind ${per('Tailwind')}\n  CSS      ${per('Css')}\n  ratio ${(median(times.Tailwind) / median(times.Css)).toFixed(2)}`)
}
rmSync(folder, { recursive: true, force: true })
