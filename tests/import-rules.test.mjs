import { ESLint } from 'eslint'
// What each folder of src/ can import: the rules of eslint.config.ts, one by one. A pattern that stops matching fails
// nothing in the linter.
import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('..', import.meta.url)), ruleFilter: ({ ruleId }) => ruleId === 'no-restricted-imports' })
const button = 'src/app/composables/useModal.ts'
const options = 'src/module/options.ts'

/** Whether the rule lets a file have an import. */
async function allows(file, statement) {
	const [{ messages }] = await eslint.lintText(`${statement}\n`, { filePath: file })
	assert.ok(!messages.some(({ fatal }) => fatal), messages[0]?.message)
	return messages.length === 0
}

for (const [name, file, statement] of [
	['a utility from a composable', button, "import { a } from '../utils/a'"],
	['messages from the module', options, "import { a } from '../app/messages/es'"],
	['Node from the module', options, "import { a } from 'node:fs'"],
]) {
	test(`the linter allows ${name}`, async () => assert.ok(await allows(file, statement)))
}

for (const [name, file, statement] of [
	['the extension of a source', button, "import { a } from '../utils/a.js'"],
	['the package by its name', button, "import type { A } from '@meekojs/ui/runtime'"],
	['src/module from the app', button, "import { a } from '../../module/options'"],
	['an entry of the package from the app', button, "import { a } from '../../runtime'"],
	['Node from the app', button, "import { a } from 'node:fs'"],
	['a utility from the module', options, "export { a } from '../app/utils/a'"],
	['a component from the module', options, "import type { A } from '../app/components/UIButton.meeko'"],
]) {
	test(`the linter rejects ${name}`, async () => assert.ok(!(await allows(file, statement))))
}
