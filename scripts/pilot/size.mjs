// Pilot (not for main): the browser build of real apps with both packages.
// Needs .meeko/pilot/css and .meeko/pilot/tailwind: the published files of the package (`files` of package.json) built with each
// card; in the css one, dist/app/components/Card/theme.js without the classes of cardTheme, which other components still import.
import { buildProject } from '@meekojs/meeko/build'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

import { meekoRoot } from '../meeko-package.mjs'
import { createFixture } from '../test-support/fixture.ts'
import { root } from './render.mjs'

const [kind] = process.argv.slice(2)
const card = '<UICard title="T" description="D" variant="soft" color="primary"><p>Hola</p></UICard>'
const more = '<UIButton>Ir</UIButton><UIInput /><UIBadge>Nuevo</UIBadge><UIAlert title="A" /><UISkeleton /><UISwitch label="S" /><UIAvatar name="Ana" />'
const apps = {
	none: { 'app/pages/index.meeko': '<template><p>Hola</p></template>' },
	card: { 'app/pages/index.meeko': `<template>${card}</template>` },
	several: { 'app/pages/index.meeko': `<template>${card}${more}</template>`, 'app/pages/other.meeko': '<template><UIButton>Otra</UIButton></template>' },
	severalWithoutCard: { 'app/pages/index.meeko': `<template>${more}</template>`, 'app/pages/other.meeko': '<template><UIButton>Otra</UIButton></template>' },
}
const cleanups = []
const log = console.log
console.log = console.warn = () => {}
for (const [name, files] of Object.entries(apps)) {
	const { root: app } = await createFixture({ after: (task) => cleanups.push(task) }, join(root, '.meeko', 'tests'), 'pilot-size-', {
		files: {
			'.git/HEAD': 'ref: refs/heads/main\n',
			'.gitignore': 'node_modules/\n.meeko/\n',
			'package.json': '{ "private": true, "type": "module" }',
			'meeko.config.mjs': "export default { modules: ['@meekojs/ui'] }",
			'app/styles/main.css': "@import 'tailwindcss';\n@import '@meekojs/ui';\n",
			...files,
		},
		links: { '@meekojs/meeko': meekoRoot, '@meekojs/ui': join(root, '.meeko', 'pilot', kind), tailwindcss: join(root, 'node_modules', 'tailwindcss') },
	})
	await buildProject(app)
	const assets = join(app, '.meeko', 'output', 'client', 'assets')
	const sizes = { css: [0, 0], js: [0, 0] }
	const sheets = []
	for (const file of await readdir(assets)) {
		const type = file.split('.').pop()
		if (!sizes[type]) continue
		const content = await readFile(join(assets, file))
		sizes[type][0] += content.length
		sizes[type][1] += gzipSync(content, { level: 9 }).length
		if (type === 'css') sheets.push(`${file.replace(/-[\w-]{8}\./, '.')}:${content.length}`)
	}
	log(JSON.stringify({ kind, app: name, cssRaw: sizes.css[0], cssGzip: sizes.css[1], jsRaw: sizes.js[0], jsGzip: sizes.js[1], sheets }))
}
for (const task of cleanups) await task()
