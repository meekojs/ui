import { buildProject } from '@meekojs/meeko/build'
import assert from 'node:assert/strict'
import { readdir, readFile, symlink, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { usedFiles, usedSheets } from '../dist/module/used-styles.js'
import { meekoRoot } from '../scripts/meeko-package.mjs'
import { createFixture } from '../scripts/test-support/fixture.ts'

const packageRoot = fileURLToPath(new URL('..', import.meta.url))

/** A class that only the sheet of each component has. */
const sheetClass = { Carousel: '.ui-carousel__viewport', Badge: '.ui-badge__dot', Button: '.ui-button--icon', Calendar: '.ui-calendar__day', InputOTP: '.ui-input-otp__caret', Progress: '.ui-progress__indicator', Skeleton: '.ui-skeleton__row', Resizable: '.ui-resizable__handle' }

/** What a published component ships beside its source. */
const declaration = "import type { ComponentModule } from '@meekojs/meeko'\ndeclare const component: ComponentModule<{}>\nexport = component\n"

/**
 * What the browser build of an app with these files writes: the text of its sheets and of its scripts. It stays on the drive of the packages, because Meeko imports
 * their components by relative path. With `linked`, the project opens through a link, as a short Windows name does.
 */
async function builtAssets(context, files, { linked = false } = {}) {
	const { root } = await createFixture(context, join(packageRoot, '.meeko', 'tests'), 'used-styles-', {
		files: {
			'package.json': '{ "private": true, "type": "module" }',
			'meeko.config.mjs': "export default { modules: ['@meekojs/ui', 'kit'] }",
			'node_modules/kit/package.json': '{ "name": "kit", "type": "module", "exports": "./index.js" }',
			'node_modules/kit/index.js': `import { defineMeekoModule } from '@meekojs/meeko/framework'
export default defineMeekoModule({ meta: { name: 'kit' }, setup: (_options, meeko) => meeko.addComponentsDir(new URL('components', import.meta.url), { prefix: 'Kit' }) })`,
			'node_modules/kit/components/Meter.d.meeko.ts': declaration,
			'node_modules/kit/components/Meter.meeko': '<template><UIProgress label="Carga" bind:value="1" /></template>',
			'node_modules/kit/components/Idle.d.meeko.ts': declaration,
			'node_modules/kit/components/Idle.meeko': '<template><UICarousel label="Fotos" /></template>',
			...files,
		},
		links: { '@meekojs/meeko': meekoRoot, '@meekojs/ui': packageRoot },
	})
	const link = `${root}-link`
	if (linked) {
		await symlink(root, link, 'junction')
		context.after(() => unlink(link))
	}
	await buildProject(linked ? link : root)
	const assets = join(root, '.meeko', 'output', 'client', 'assets')
	const names = await readdir(assets)
	const read = async (extension) => (await Promise.all(names.filter((name) => name.endsWith(extension)).map((name) => readFile(join(assets, name), 'utf8')))).join('\n')
	return { css: (await read('.css')).replaceAll('\\', ''), code: await read('.js') }
}

const sheetsIn = (css) => Object.keys(sheetClass).filter((name) => new RegExp(`\\${sheetClass[name]}(?![\\w-])`).test(css))

for (const { title, template, expected, linked } of [
	{ title: 'leaves out the sheet of a component that nothing uses', template: '<UIButton>Ok</UIButton>', expected: ['Button'] },
	{ title: 'leaves it out too if the project opens through a link', template: '<UIButton>Ok</UIButton>', expected: ['Button'], linked: true },
	// The page and the plugin of the modals import the registry by two paths of the same file, as in Windows with `\\` and `/`.
	{ title: 'ends if the page of a project opened through a link also loads a component by name', template: '<UIButton on:click="() => resolveComponent(\'UISkeleton\')">Ok</UIButton>', expected: ['Button', 'Skeleton'], linked: true },
	{ title: 'keeps the sheet of a component that only another one imports', template: "<UINavigationTabs label=\"Secciones\" bind:items=\"[{ label: 'A', href: '#a', badge: '1' }]\" />", expected: ['Badge'] },
	// `meeko build` sends every component to the browser, because any of them may be the one: each one needs its styles.
	{ title: 'keeps every sheet if the name of a component is only in the data', template: '<UIButton on:click="async () => resolveComponent((await (await fetch(\'/block.json\')).json()).name)">Ok</UIButton>', expected: Object.keys(sheetClass) },
]) {
	test(`the browser build ${title}`, async (context) => {
		const { css } = await builtAssets(context, { 'app/pages/index.meeko': `<template>${template}</template>` }, { linked })
		assert.deepEqual(sheetsIn(css), expected)
	})
}

test('the browser build keeps the selectors and the colors that the browser resolves, instead of guessing them by language or by the theme of the system', async (context) => {
	const { css } = await builtAssets(context, { 'meeko.config.mjs': "export default { modules: ['@meekojs/ui'], theme: true }", 'app/styles/main.css': '.own { color: light-dark(#111, #eee); }', 'app/pages/index.meeko': '<template><UIPagination bind:total="50" /></template>' })
	assert.match(css, /\.ui-pagination__icon:dir\(rtl\)/)
	assert.doesNotMatch(css, /:lang\(/)
	assert.match(css, /light-dark\(/, 'what Meeko already excludes stays excluded')
})

test('the index of sheets keeps the line of each component in use, whose own @import brings what it needs', () => {
	const index = "@import '../components/public/Badge/style.css';\n@import '../components/public/Button/style.css';\n@import '../components/public/Item/Group/style.css';\n"
	assert.equal(usedSheets(index, new Set(['app/components/public/Button/Index', 'app/components/public/Item/Group/Index'])), "@import '../components/public/Button/style.css';\n@import '../components/public/Item/Group/style.css';\n")
	assert.equal(usedSheets(index, new Set(['app/components/public/Badge/logic'])), '', 'another file of its folder does not bring the sheet')
	assert.equal(usedSheets(index, new Set()), '')
})

// One page for every way to reach a component: each build takes seconds, and the list names the one that fails.
test('the browser build styles only the components that the app reaches', async (context) => {
	const page = `<script lang="ts">
	// Loaded by name: one of UI, and one of another package that uses UIProgress.
	const load = () => Promise.all([resolveComponent('UIInputOTP'), resolveComponent('KitMeter')])
	// Composed when it runs: every component that starts so keeps its styles.
	const loadSized = (suffix: 'able') => resolveComponent(\`UIResiz\${suffix}\`)
</script>
<template>
	<UISkeleton />
	<UIDatePicker label="Fecha" />
	<button type="button" on:click="load">Abrir</button>
	<button type="button" on:click="() => loadSized('able')">Ajustar</button>
</template>`
	// Calendar comes with UIDatePicker, which imports it. Nothing names KitIdle, which uses UICarousel.
	const { css } = await builtAssets(context, { 'app/pages/index.meeko': page })
	assert.deepEqual(sheetsIn(css), ['Badge', 'Button', 'Calendar', 'InputOTP', 'Progress', 'Skeleton', 'Resizable'], 'a sheet follows its component: from another package and by name too')
})

test('the browser build keeps the modals of a package, with their styles: `useModal().open()` may take their names from the data', async (context) => {
	const { css, code } = await builtAssets(context, {
		'node_modules/kit/index.js': `import { defineMeekoModule } from '@meekojs/meeko/framework'
export default defineMeekoModule({ meta: { name: 'kit' }, setup: (_options, meeko) => meeko.addComponentsDir(new URL('components', import.meta.url)) })`,
		'node_modules/kit/components/ModalPromo.d.meeko.ts': declaration,
		'node_modules/kit/components/ModalPromo.meeko': '<template><UIModal title="Oferta" class="kit-promo"><UISkeleton /></UIModal></template>',
		'node_modules/kit/components/Idle.meeko': '<template><UICarousel label="Fotos" class="kit-idle" /></template>',
		'app/pages/index.meeko': `<script lang="ts">
	const modal = useModal()
	const open = async () => modal.open(...(await (await fetch('/modal.json')).json()))
</script>
<template><button type="button" on:click="open">Abrir</button></template>`,
	})
	assert.match(code, /kit-promo/)
	assert.doesNotMatch(code, /kit-idle/, 'a component that is not a modal still needs its name in the code')
	assert.deepEqual(
		sheetsIn(css).filter((name) => ['Skeleton', 'Carousel'].includes(name)),
		['Skeleton'],
	)
})

// Rolldown answers `load` before it resolves the imports of a module, unless it is asked to wait: since 1.4 the
// list arrives empty, and without this every component looked unused.
for (const { title, resolves, kept } of [
	{ title: 'waits for the imports of each module', resolves: true, kept: ['app/components/public/Skeleton/Index', 'app/components/public/Carousel/Index'] },
	{ title: 'keeps the whole sheet if the bundler does not tell what the registry imports', resolves: false, kept: undefined },
]) {
	test(`the search of the components in use ${title}`, async (context) => {
		const { root } = await createFixture(context, join(packageRoot, '.meeko', 'tests'), 'used-graph-', {
			files: {
				'.meeko/components.ts': '"UISkeleton": () => import("../ui/app/components/public/Skeleton/Index.meeko"),\n"UICarousel": () => import("../ui/app/components/public/Carousel/Index.meeko"),\n',
				'entry.ts': '',
				'ui/app/components/public/Skeleton/Index.meeko': '',
				'ui/app/components/public/Carousel/Index.meeko': '',
			},
		})
		const file = (name) => join(root, name).replaceAll('\\', '/')
		const components = ['Skeleton', 'Carousel'].map((name) => file(`ui/app/components/public/${name}/Index.meeko`))
		const graph = {
			load: async ({ id, resolveDependencies }) => ({ code: '', importedIds: [], dynamicallyImportedIds: resolves && resolveDependencies && id === file('.meeko/components.ts') ? components : [] }),
		}
		const used = await usedFiles(graph, { entries: [file('entry.ts')], registry: join(root, '.meeko/components.ts'), packageFolders: [file('ui/')] })
		assert.deepEqual(used && [...used], kept, 'without the imports of the registry nothing is known')
	})
}
