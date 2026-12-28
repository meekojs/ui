// The types of the pieces are in their own files, so TypeScript needs their declarations first: `.meeko/types/src`, which
// tsconfig.json joins with `src`.
import { globSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { declareComponents } from './copy-components.mjs'
import { meekoCli } from './meeko-package.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
rmSync(join(root, '.meeko', 'types', 'src'), { force: true, recursive: true })
await declareComponents(
	meekoCli,
	root,
	globSync('src/app/components/**/*.meeko', { cwd: root }).map((file) => join(root, file)),
)
