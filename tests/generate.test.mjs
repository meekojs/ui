import assert from 'node:assert/strict'
import test from 'node:test'

import { apiText, packageApi } from '../scripts/generate/api.ts'
import { catalogText, packageCatalog } from '../scripts/generate/catalog.ts'
import { metadataProblems } from '../scripts/generate/metadata.ts'
import { sharedMembers, sharedProps } from '../scripts/generate/sharedDescriptions.ts'
import { componentSymbols, entryExports, sinceIndex, sinceText } from '../scripts/generate/since.ts'
import { readComponents } from '../scripts/generate/sources.ts'

test('the API of a piece is what its source declares, also what it takes from another one', () => {
	const { UIAutoField, UISelect, UITheme } = readComponents()
	const prop = ({ props }, name) => props.find((entry) => entry.name === name)

	assert.deepEqual(prop(UISelect, 'clearable'), { name: 'clearable', type: 'boolean', description: 'With something chosen, a button takes it away, as Delete does.', default: 'false' })
	assert.deepEqual(prop(UISelect, 'label'), { name: 'label', type: 'string', description: sharedProps.label, required: true }, 'from UIField')
	assert.equal(prop(UITheme, 'href'), undefined, 'UITheme leaves it out of those of UIButton')
	assert.equal(prop(UIAutoField, 'label').required, true)
	assert.equal(prop(UIAutoField, 'control').required, undefined, 'only some alternatives ask for it')
	assert.deepEqual(UISelect.models, [{ name: 'model', type: 'UIChoice<T, M>' }])
	assert.deepEqual(UISelect.events, [{ name: 'opening', description: sharedMembers['on:opening'], params: [] }])
	assert.deepEqual(UISelect.snippets.find(({ name }) => name === 'option').params, ['option'])
	assert.match(UISelect.notes, /^A box like that of UIInput/)
})

test('every prop, snippet and event says what it is', () => {
	const silent = Object.entries(readComponents()).flatMap(([component, { props, snippets, events }]) => [...props, ...snippets, ...events].filter(({ description }) => !description).map(({ name }) => `${component}.${name}`))
	assert.deepEqual(silent, [], 'write its JSDoc in the piece or, if it means the same in several, in scripts/generate/sharedDescriptions.ts')
})

/** A component with the four kinds of members, as readComponents() gives it. */
const tabs = {
	props: [
		{ name: 'items', type: 'readonly UITab[]', description: 'Las pestañas.', required: true },
		{ name: 'size', type: 'sm | md', description: 'El tamaño.', default: 'md' },
		{ name: 'class', type: 'string' },
	],
	models: [{ name: 'model', type: 'string' }],
	snippets: [
		{ name: 'tab', params: ['item'] },
		{ name: 'badge', params: [] },
	],
	events: [{ name: 'change', params: ['value'] }],
}

test('the symbols of a component leave out what every one takes and what no template can name', () => {
	assert.deepEqual(componentSymbols(tabs), { props: ['items', 'size'], members: ['model', 'on:change', 'snippet:tab', 'snippet:badge'] })
})

test('the entries publish the public name of each export', () => {
	assert.deepEqual(entryExports("export { default } from './module'\nexport type { A, B as C } from './a'\nexport {\n\ttype D,\n\te,\n} from './b'\n"), ['A', 'C', 'D', 'e'])
})

const stored = {
	version: '2.0.0',
	exports: { '1.9.0': ['useOld'], '1.10.0': ['useToast'], unreleased: ['useNext'] },
	components: { UITabs: { since: '1.9.0', props: { '1.9.0': ['items'] }, members: { '1.9.0': ['on:change', 'model', 'snippet:tab'], unreleased: ['snippet:badge'] } } },
}
const symbols = { exports: ['useToast', 'useNext', 'useNew'], components: { UITabs: componentSymbols(tabs), UINew: { props: ['label'], members: [] } } }

test('a stored symbol keeps its version, a new one is unreleased and one that is gone leaves', () => {
	assert.deepEqual(sinceIndex(symbols, stored, '2.0.0'), {
		version: '2.0.0',
		exports: { '1.10.0': ['useToast'], unreleased: ['useNew', 'useNext'] },
		components: {
			UINew: { since: 'unreleased', props: { unreleased: ['label'] } },
			UITabs: { since: '1.9.0', props: { '1.9.0': ['items'], unreleased: ['size'] }, members: { '1.9.0': ['model', 'on:change', 'snippet:tab'], unreleased: ['snippet:badge'] } },
		},
	})
})

test('what was unreleased takes the version of the package when it goes up', () => {
	const { version, exports, components: indexed } = sinceIndex(symbols, stored, '2.1.0')
	assert.equal(version, '2.1.0')
	assert.deepEqual(Object.entries(exports), [
		['1.10.0', ['useToast']],
		['2.1.0', ['useNew', 'useNext']],
	])
	assert.equal(indexed.UINew.since, '2.1.0')
	assert.deepEqual(indexed.UITabs.members['2.1.0'], ['snippet:badge'])
})

const manifest = { name: '@meekojs/ui', version: '2.0.0', exports: { '.': {}, './runtime': {}, './styles/layers.css': '', './package.json': '', './api.json': '' } }
const metadata = { UITabs: { group: 'navigation', summary: 'Tabs' }, UINew: { group: 'form', summary: 'New' } }
const since = sinceIndex(symbols, stored, '2.0.0')

test('the catalog has a line per entry and per component, and its entries keep their stored version', () => {
	const catalog = packageCatalog(manifest, metadata, since, {
		version: '2.0.0',
		pieces: [
			{ id: '@meekojs/ui', since: '1.8.0' },
			{ id: '@meekojs/ui/runtime', since: 'unreleased' },
		],
	})
	assert.deepEqual(
		catalog.pieces.map(({ id, kind, since: version }) => [id, kind, version]),
		[
			['@meekojs/ui', 'module', '1.8.0'],
			['@meekojs/ui/runtime', 'module', 'unreleased'],
			['@meekojs/ui/styles/layers.css', 'module', 'unreleased'],
			['UINew', 'component', 'unreleased'],
			['UITabs', 'component', '1.9.0'],
		],
	)
	assert.deepEqual(catalog.pieces.at(-1), { id: 'UITabs', kind: 'component', audience: 'app', since: '1.9.0', summary: 'Tabs', guide: 'ui-components#UITabs' })
})

test('the API of a component joins its sources, its metadata and the versions later than its own', () => {
	const { UITabs } = packageApi({ UITabs: tabs, UINew: { ...tabs, props: [], models: [], snippets: [], events: [] } }, metadata, since).components
	assert.deepEqual([UITabs.group, UITabs.summary, UITabs.since], ['navigation', 'Tabs', '1.9.0'])
	assert.deepEqual(UITabs.props.slice(0, 2), [
		{ name: 'items', type: 'readonly UITab[]', description: 'Las pestañas.', required: true },
		{ name: 'size', type: 'sm | md', description: 'El tamaño.', default: 'md', since: 'unreleased' },
	])
	assert.deepEqual(UITabs.events, [{ name: 'change', params: ['value'] }])
})

test('each generated text is JSON that reads back the same, with a line per item', () => {
	const catalog = packageCatalog(manifest, metadata, since, { version: '2.0.0', pieces: [] })
	const api = packageApi({ UITabs: tabs }, metadata, since)
	assert.deepEqual(JSON.parse(sinceText(since)), since)
	assert.deepEqual(JSON.parse(catalogText(catalog)), catalog)
	assert.deepEqual(JSON.parse(apiText(api)), api)
	assert.equal(
		catalogText(catalog).match(/"id"/g).length,
		catalogText(catalog)
			.split('\n')
			.filter((line) => line.includes('"id"')).length,
	)
	assert.equal(
		apiText(api)
			.split('\n')
			.filter((line) => line.includes('"name"')).length,
		tabs.props.length + tabs.models.length + tabs.snippets.length + tabs.events.length,
	)
})

test('what is written by hand about the pieces is compared with those that exist', () => {
	const box = { group: 'form', summary: 'Box' }

	assert.deepEqual(metadataProblems(['UIBox'], { UIBox: box }), [])
	assert.deepEqual(metadataProblems(['UIBox', 'UINew'], { UIBox: box }), ['UINew has no summary in scripts/generate/metadata.ts'])
	assert.deepEqual(metadataProblems(['UIBox'], { UIBox: { ...box, summary: ' ' } }), ['UIBox has no summary in scripts/generate/metadata.ts'])
	assert.deepEqual(metadataProblems(['UIBox'], { UIBox: box, UIOld: box }), ['scripts/generate/metadata.ts describes UIOld, which does not exist'])
})
