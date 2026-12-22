import { fileURLToPath } from 'node:url'

import { meekoRoot, viteRoot } from '../../scripts/meeko-package.mjs'
import { createFixture } from '../../scripts/test-support/fixture.ts'

const packageRoot = fileURLToPath(new URL('../../', import.meta.url))

/** The root of an app that only registers the main module of the package, for what reads a project without starting it. */
export async function createUIApp(context) {
	const { root } = await createFixture(context, fileURLToPath(new URL('../../.meeko/', import.meta.url)), 'ui-app-', {
		files: {
			'package.json': JSON.stringify({ name: 'ui-app-fixture', private: true, type: 'module' }),
			'meeko.config.mjs': "export default { modules: ['@meekojs/ui'] }\n",
			'app/pages/index.meeko': '<template><UIPage /></template>\n',
		},
		links: { '@meekojs/meeko': meekoRoot, '@meekojs/ui': packageRoot, vite: viteRoot },
	})
	return root
}
