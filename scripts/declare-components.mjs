// The types of the pieces are in their own files, so TypeScript needs their declarations first: `.meeko/types/src`, which
// tsconfig.json joins with `src`.
import { spawnSync } from 'node:child_process'
import { globSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { meekoCli } from './meeko-package.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
rmSync(join(root, '.meeko', 'types', 'src'), { force: true, recursive: true })
// One process for all of them: loading the CLI and TypeScript is most of the cost of one. It prints the path of each declaration.
const declared = spawnSync(process.execPath, [meekoCli, 'types', ...globSync('src/app/components/**/*.meeko', { cwd: root })], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true })
if (declared.error) throw declared.error
process.exitCode = declared.status ?? 1
