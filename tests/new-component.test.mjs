import assert from 'node:assert/strict'
import test from 'node:test'
import { format, resolveConfig } from 'prettier'

import { parseInfo } from '../scripts/generate/info.ts'
import { newComponent } from '../scripts/new-component.ts'

const folder = 'src/app/components/public'

test('a new component has its folder, its demo and its test, with the names of its path', () => {
	const files = newComponent('Item/Sample')
	assert.deepEqual(Object.keys(files), [`${folder}/Item/Sample/Index.meeko`, `${folder}/Item/Sample/types.ts`, `${folder}/Item/Sample/style.css`, `${folder}/Item/Sample/info.ts`, 'playground/app/demos/ItemSample.meeko', 'tests/item-sample.test.mjs'])
	assert.match(files[`${folder}/Item/Sample/Index.meeko`], /from '\.\.\/\.\.\/\.\.\/\.\.\/lib\/theme\/defaults'[\s\S]*uiTheme\('itemSample'/)
	assert.equal(parseInfo(files[`${folder}/Item/Sample/info.ts`], 'public/Item/Sample').propsType, 'UIItemSampleProps')
})

test('the files of a new component have the format of the repository', async () => {
	const config = await resolveConfig(new URL('../package.json', import.meta.url))
	for (const [filepath, text] of Object.entries(newComponent('Rating'))) assert.equal(await format(text, { ...config, filepath }), text, filepath)
})

for (const name of ['', 'rating', 'UIRating', '../Rating', 'Item/']) {
	test(`"${name}" is not a name for a component`, () => {
		assert.throws(() => newComponent(name), /is not a name for a component/)
	})
}
