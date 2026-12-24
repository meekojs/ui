import { ESLint } from 'eslint'
// What each folder of src/ can import: the rules of eslint.config.ts, one by one. A pattern that stops matching fails
// nothing in the linter.
import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('..', import.meta.url)), ruleFilter: ({ ruleId }) => ruleId === 'no-restricted-imports' })
const button = 'src/app/components/public/Button/logic.ts'
const posts = 'src/app/components/public/Blog/Posts/logic.ts'
const look = 'src/app/lib/theme/look.ts'
const options = 'src/module/options.ts'

/** Whether the rule lets a file have an import. */
async function allows(file, statement) {
	const [{ messages }] = await eslint.lintText(`${statement}\n`, { filePath: file })
	assert.ok(!messages.some(({ fatal }) => fatal), messages[0]?.message)
	return messages.length === 0
}

for (const [name, file, statement] of [
	['its own internal/ and logic.ts', button, "import { a } from './internal/a'"],
	['the internal/ of its family', posts, "import { a } from '../internal/a'"],
	['the types of another component', button, "import type { A } from '../Card/types'"],
	['lib from a component', button, "import { a } from '../../../lib/theme/look'"],
	['only the types of a component from lib', look, "import type { A } from '../../components/public/Button/types'"],
	['the type of every info.ts from one', 'src/app/components/public/Button/info.ts', "import type { ComponentInfo } from '../../info'"],
	['messages from the module', options, "import { a } from '../app/messages/resolve'"],
	['Node from the module', options, "import { a } from 'node:fs'"],
	['an optional component from its entry', 'src/editor.ts', "export { a } from './app/components/optional/MarkdownEditor/logic'"],
]) {
	test(`the linter allows ${name}`, async () => assert.ok(await allows(file, statement)))
}

for (const [name, file, statement] of [
	['the extension of a source', button, "import { a } from './internal/a.js'"],
	['the package by its name', button, "import type { A } from '@meekojs/ui/runtime'"],
	['the internal/ of another component', button, "import { a } from '../Card/internal/a'"],
	['the logic.ts of another component', button, "import { a } from '../Card/logic'"],
	['an info.ts, its own', button, "import info from './info'"],
	['an info.ts, that of another', button, "import info from '../Card/info'"],
	['src/module from the app', button, "import { a } from '../../../../module/options'"],
	['an entry of the package from the app', look, "import { a } from '../../../runtime'"],
	['Node from the app', look, "import { a } from 'node:fs'"],
	['an optional component from another', button, "import type { A } from '../../optional/MarkdownEditor/types'"],
	['the code of a component from lib', look, "import { a } from '../../components/shared/a'"],
	['lib from the module', options, "export { a } from '../app/lib/theme/look'"],
	['a component from the module', options, "import type { A } from '../app/components/public/Button/types'"],
]) {
	test(`the linter rejects ${name}`, async () => assert.ok(!(await allows(file, statement))))
}
