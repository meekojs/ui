// Creates a component with everything it needs to work: its folder, its demo and its test. Then it runs the generation,
// which registers it. What is left to write says TODO, and `bun run generate:check` does not let it through.
//
//   bun run new Rating        UIRating, in src/app/components/public/Rating
//   bun run new Item/Badge    UIItemBadge, of the family of UIItem
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { defaultsKey, kebab } from './generate/names.ts'
import { root } from './generate/sources.ts'

/** The files of a new component by their path from the root. `path` is its folder in `public/`: `Rating`, `Item/Badge`. */
export function newComponent(path: string): Record<string, string> {
	if (!/^[A-Z][A-Za-z\d]*(?:\/[A-Z][A-Za-z\d]*)*$/.test(path) || /^UI[A-Z]/.test(path)) throw new Error(`"${path}" is not a name for a component: write it in PascalCase and without UI, such as Rating or Item/Badge`)
	const name = path.replaceAll('/', '')
	const word = kebab(name)
	const folder = `src/app/components/public/${path}`
	/** From the folder of the component to `src/app`. */
	const app = '../'.repeat(path.split('/').length + 2)
	return {
		[`${folder}/Index.meeko`]: `<script lang="ts">
	import type { UI${name}Props } from './types'

	import { uiTheme } from '${app}lib/theme/defaults'

	const props = defineProps<UI${name}Props>()

	const theme = uiTheme('${defaultsKey(name)}', () => props)

	const snippets = defineSnippets<{
		/** El contenido. */
		default: []
	}>()
</script>

<template>
	<div bind:class="['ui-component ui-${word}', theme.ui.base, theme.class]">
		<render snippet="snippets.default" />
	</div>
</template>
`,
		[`${folder}/types.ts`]: `import type { UIPartProps } from '${app}types/theme'

/**
 * TODO: qué es, cuándo se usa y qué componente usar en su lugar cuando no.
 *
 * **Accesibilidad.** TODO: qué elemento es y qué lee un lector de pantalla.
 *
 * @example \`<UI${name}>Contenido</UI${name}>\`
 */
export type UI${name}Props = UIPartProps<
	'base',
	{
		/** Clases adicionales del elemento raíz; equivale a \`ui.base\`. */
		class?: string
	}
>
`,
		[`${folder}/style.css`]: `@layer ui.components {
	.ui-${word} {
		color: var(--ui-foreground);
	}
}
`,
		[`${folder}/info.ts`]: `import type { ComponentInfo } from '${app}components/info'
import type { UI${name}Props } from './types'

export default {
	group: 'data',
	summary: 'TODO: what it is for, in one line and in English',
	defaults: [],
} satisfies ComponentInfo<UI${name}Props>
`,
		[`playground/app/demos/${name}.meeko`]: `<script lang="ts">
	const props = defineProps<DemoProps<UI${name}Props>>()
</script>

<template>
	<UI${name} bind="props.values">Contenido</UI${name}>
</template>
`,
		[`tests/${word}.test.mjs`]: `import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, tag } from './helpers/group-render.mjs'
import { renderComponent } from './helpers/render-ssr.mjs'

test('UI${name} paints its content, and its class and ui reach the root', async (context) => {
	const html = await renderComponent(context, '${name}', \`<Component class="mine" bind:ui="{ base: 'my-base' }">Contenido</Component>\`)
	assert.match(html, /^<div[^>]*>\\s*Contenido\\s*<\\/div>$/)
	assert.deepEqual(attribute(tag(html, /^<div/), 'class').split(' '), ['ui-component', 'ui-${word}', 'my-base', 'mine'])
})
`,
	}
}

if (import.meta.main) {
	const files = newComponent(process.argv[2] ?? '')
	const taken = Object.keys(files).filter((file) => existsSync(`${root}/${file}`))
	if (taken.length) throw new Error(`Nothing was written, these files exist: ${taken.join(', ')}`)
	for (const [file, text] of Object.entries(files)) {
		mkdirSync(dirname(`${root}/${file}`), { recursive: true })
		writeFileSync(`${root}/${file}`, text)
	}
	console.log(
		`Created:\n${Object.keys(files)
			.map((file) => `  ${file}`)
			.join('\n')}`,
	)
	const { status } = spawnSync(process.execPath, [`${root}/scripts/generate/index.ts`], { cwd: root, stdio: 'inherit' })
	if (status === 0) console.log(`Next: write what says TODO, then \`bun run dev\` to see it and \`bun run build\` with \`bun test ${Object.keys(files).at(-1)}\` to test it`)
	process.exitCode = status ?? 1
}
