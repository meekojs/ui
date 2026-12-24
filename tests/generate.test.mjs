import assert from 'node:assert/strict'
import test from 'node:test'

import { apiText, packageApi } from '../scripts/generate/api.ts'
import { catalogText, packageCatalog } from '../scripts/generate/catalog.ts'
import { defaultProps, defaultsProblems, defaultsTypes } from '../scripts/generate/defaults.ts'
import { publicTypes } from '../scripts/generate/exports.ts'
import { parseInfo } from '../scripts/generate/info.ts'
import { metadataProblems } from '../scripts/generate/metadata.ts'
import { defaultsKey } from '../scripts/generate/names.ts'
import { componentSymbols, entryExports, sinceIndex, sinceText } from '../scripts/generate/since.ts'
import { describedDefault, readComponents } from '../scripts/generate/sources.ts'
import { colors } from '../src/app/lib/theme/look.ts'

const components = readComponents()
const prop = (component, name) => components[component].props.find((entry) => entry.name === name)

test('a prop has the type, the default and the description that the sources declare', () => {
	assert.equal(prop('UIPage', 'as').type, 'main | div', 'a union of literals is written out, not by the name of its alias')
	assert.equal(prop('UIPage', 'as').default, 'main', 'the default of a destructuring in defineProps')
	assert.equal(prop('UIPage', 'id').default, 'contenido', 'a constant gives its value, not its name')
	assert.equal(prop('UIHeader', 'sticky').default, 'true', 'the default of the argument of defineProps')
	assert.equal(prop('UIHeader', 'brand').type, 'UIBrand', 'a type that is no union of literals keeps the name its declaration writes')
	assert.match(prop('UIApp', 'toastMax').description, /^Cuántos avisos/)
})

const defaultSources = [
	['the JSDoc of a boolean that is true', 'UIModal', 'closeOnEscape', 'true'],
	['the JSDoc of a variant', 'UIButton', 'variant', 'solid'],
	['the JSDoc of a text that two components share', 'UICombobox', 'offset', '0'],
	['the defaultVariants of the recipe', 'UICard', 'padding', 'md'],
	['the defaultVariants spread from another recipe', 'UICombobox', 'searchable', 'false'],
	['nothing when the recipe value is not one the prop takes', 'UIPopover', 'role', undefined],
]

for (const [source, component, propName, expected] of defaultSources) {
	test(`the default of a prop comes from ${source}`, () => {
		assert.equal(prop(component, propName).default, expected)
	})
}

const size = { control: 'select', options: ['sm', 'md', 'lg'] }
const statements = [
	['a quoted literal', '`"md"` por defecto.', size, 'md'],
	['a literal with a gloss', '`"md"` (48rem) por defecto.', size, 'md'],
	['a literal before the parenthesis', '`sm`, `md` (por defecto) o `lg`.', size, 'md'],
	['a literal inside the parenthesis', 'Pequeño (`sm`, por defecto) o grande.', size, 'sm'],
	['the first of two', '`0` por defecto y `300` con `manual`.', { control: 'number' }, '0'],
	['a bare number', 'Espera antes de abrir; 0 por defecto.', { control: 'number' }, '0'],
	['a boolean after the words', 'Por defecto, `true`.', { control: 'boolean' }, 'true'],
	['a condition of another prop', 'Con `mode="hint"`, `"md"` por defecto.', size, undefined],
	['a boolean that depends on the data', 'Por defecto, `true` si `href` empieza por `https://`.', { control: 'boolean' }, undefined],
	['a value the control does not take', '`"xl"` por defecto.', size, undefined],
	['a message key', 'Por defecto, `popover.label`.', { control: 'text' }, undefined],
]

for (const [name, description, editing, expected] of statements) {
	test(`the default that a JSDoc states: ${name}`, () => {
		assert.equal(describedDefault(description, editing, 'UIBox'), expected)
	})
}

test('a prop is required only when every alternative of the type of the props asks for it', () => {
	assert.equal(prop('UICopyButton', 'value').required, true)
	assert.equal(prop('UIButton', 'aria-label').required, false, 'only an icon button requires it')
})

test('the parts of `ui` and the attributes of the root are not props', () => {
	const { props, parts, attributes } = components.UIPage
	assert.ok(parts.some(({ name }) => name === 'base'))
	assert.equal(attributes, true)
	assert.deepEqual(
		props.filter(({ name }) => ['ui', 'lang', 'onClick'].includes(name)),
		[],
	)
	assert.equal(components.UIApp.attributes, false)
})

test('a component has its notes, with a paragraph per blank line of its JSDoc', () => {
	const paragraphs = components.UITable.notes.split('\n\n')
	assert.ok(paragraphs.length > 1)
	assert.ok(paragraphs.every((paragraph) => !paragraph.includes('\n')))
	assert.doesNotMatch(components.UITable.notes, /@since|@example/)
})

test('every part of `ui` has its class', () => {
	const missing = Object.entries(components).flatMap(([name, { parts }]) => parts.filter((part) => !part.class?.startsWith('ui-')).map((part) => `${name}.${part.name}`))
	assert.deepEqual(missing, [])
})

const partClasses = [
	['the root', 'UICard', 'base', 'ui-card'],
	['a part of the component', 'UICard', 'title', 'ui-card__title'],
	['a part whose list also reads other lists', 'UIThemeToggle', 'group', 'ui-theme-toggle__group'],
	['a part of an internal component', 'UIAlert', 'title', 'ui-notice__title'],
	['a piece that several components share', 'UITableOfContents', 'chevron', 'ui-chevron'],
]
for (const [name, component, part, expected] of partClasses) {
	test(`a part of \`ui\` says its class: ${name}`, () => {
		assert.equal(components[component].parts.find((candidate) => candidate.name === part).class, expected)
	})
}

test('the variables of a component that the sheet of another reads are its own, and only its own', () => {
	const names = (component) => components[component].variables.map(({ name }) => name)
	assert.equal(components.UIMenu.variables.find(({ name }) => name === '--ui-menu-min-width')?.default, 'var(--ui-page-aside-width)', 'its panel is a `UIPopover`')
	assert.deepEqual(names('UITooltip'), ['--ui-tooltip-max-width'])
	assert.ok(!names('UIPopover').includes('--ui-menu-min-width'))
	assert.ok(!names('UICode').includes('--ui-code-max-height'), 'it is of `UICodeBlock`, which it does not render')
})

test('the variables of a component are those of its sheet, with a default when it is always the same', () => {
	const variables = Object.fromEntries(components.UICard.variables.map(({ name, default: value }) => [name, value]))
	assert.equal(variables['--ui-card-title-size'], 'var(--ui-font-size-xl)')
	assert.ok('--ui-card-padding' in variables)
	assert.equal(variables['--ui-card-padding'], undefined, 'it depends on `padding`')
	assert.equal(components.UISlider.variables.find(({ name }) => name === '--ui-slider-thumb').default, '1rem', 'the value of the token')
})

const controls = [
	['a union of literals', 'UIPage', 'as', { control: 'select', options: ['main', 'div'] }],
	['a union of the elements of a constant, in its order', 'UIAlert', 'color', { control: 'select', options: [...colors] }],
	['a union of numbers keeps them as numbers', 'UIAccordion', 'headingLevel', { control: 'select', options: [2, 3, 4, 5, 6] }],
	['a boolean', 'UIHeader', 'sticky', { control: 'boolean' }],
	['a type parameter takes its constraint', 'UIAccordion', 'multiple', { control: 'boolean' }],
	['a number', 'UIApp', 'toastMax', { control: 'number' }],
	['a text', 'UIAccordion', 'class', { control: 'text' }],
	['an array of objects', 'UISteps', 'items', { control: 'none' }],
	['an object', 'UIHeader', 'brand', { control: 'none' }],
	['a function', 'UISelect', 'by', { control: 'none' }],
]

for (const [name, component, propName, expected] of controls) {
	test(`the control of a prop: ${name}`, () => {
		const { control, options } = prop(component, propName)
		assert.deepEqual({ control, ...(options ? { options } : {}) }, expected)
	})
}

test('only a prop that is an array of objects has their shape', () => {
	assert.equal(prop('UISteps', 'items').shape, '{title, description?, date?, icon?, status?}[]')
	assert.equal(prop('UITabs', 'items').shape, '{value, label, disabled?}[]')
	assert.equal(prop('UICarousel', 'items').shape, undefined, 'a generic element has no known keys')
	assert.equal(prop('UIButton', 'size').shape, undefined)
})

test('the models have the name a template binds, their type and their default', () => {
	assert.deepEqual(components.UIModal.models[0], { name: 'model', type: 'boolean', default: 'false', control: 'boolean' })
	assert.ok(components.UICommandPalette.models.some(({ name }) => name === 'model:query'))
})

test('the snippets and events are those written in place, of a named type or one per key', () => {
	const names = (component, kind) => components[component][kind].map(({ name, params }) => (params.length ? `${name}(${params.join(', ')})` : name))
	assert.deepEqual(names('UIDrawer', 'snippets'), ['default(ready)', 'footer(ready)', 'loading', 'error(error, retry)', 'trigger(id)'], 'written in place')
	assert.deepEqual(names('UIPagination', 'events'), ['loadMore', 'change(page)'])
	assert.ok(names('UITooltip', 'snippets').includes('anchor(trigger)'), 'TooltipSnippets, a type of its types.ts')
	assert.ok(names('UITable', 'snippets').includes('cell-<key>(row, value)'), 'one per key of the row, from a mapped type')
	assert.deepEqual(names('UIThemeToggle', 'snippets'), ['<key>'], 'one per theme, from a type of the core')
	assert.ok(names('UIResizable', 'snippets').includes('panel-<id>(panel, size)'), 'one per panel, named after the key of its index')
})

test('the component of a separate module says which one', () => {
	assert.equal(components.UIMarkdownEditor.module, '@meekojs/ui/editor')
	assert.equal(components.UIButton.module, undefined)
})

/** A component with the four kinds of members, as readComponents() gives it. */
const tabs = {
	props: [
		{ name: 'items', type: 'readonly UITab[]', description: 'Las pestañas.', required: true, control: 'none', shape: '{label, badge?}[]' },
		{ name: 'size', type: 'sm | md', description: 'El tamaño.', default: 'md', required: false, control: 'select', options: ['sm', 'md'] },
		{ name: 'class', type: 'string', description: 'Clases.', required: false, control: 'text' },
	],
	parts: [{ name: 'base', class: 'ui-tabs' }],
	variables: [],
	attributes: true,
	models: [{ name: 'model', type: 'string', control: 'text' }],
	snippets: [
		{ name: 'tab', params: ['item'] },
		{ name: 'panel-<value>', params: [] },
	],
	events: [{ name: 'change', params: ['value'] }],
	fields: ['items.label', 'items.badge'],
	undeclared: [],
}

test('the symbols of a component leave out what every one takes and what no template can name', () => {
	assert.deepEqual(componentSymbols(tabs), { props: ['items', 'size'], members: ['model', 'on:change', 'snippet:tab', 'items.label', 'items.badge'] })
})

test('the entries publish the public name of each export', () => {
	assert.deepEqual(entryExports("export { default } from './module'\nexport type { A, B as C } from './a'\nexport {\n\ttype D,\n\te,\n} from './b'\n"), ['A', 'C', 'D', 'e'])
})

const stored = {
	version: '2.0.0',
	exports: { '1.9.0': ['useOld'], '1.10.0': ['useToast'], unreleased: ['useNext'] },
	components: { UITabs: { since: '1.9.0', props: { '1.9.0': ['items'] }, members: { '1.9.0': ['on:change', 'model', 'items.label', 'snippet:tab'], unreleased: ['items.badge'] } } },
}
const symbols = { exports: ['useToast', 'useNext', 'useNew'], components: { UITabs: componentSymbols(tabs), UINew: { props: ['label'], members: [] } } }

test('a stored symbol keeps its version, a new one is unreleased and one that is gone leaves', () => {
	assert.deepEqual(sinceIndex(symbols, stored, '2.0.0'), {
		version: '2.0.0',
		exports: { '1.10.0': ['useToast'], unreleased: ['useNew', 'useNext'] },
		components: {
			UINew: { since: 'unreleased', props: { unreleased: ['label'] } },
			UITabs: { since: '1.9.0', props: { '1.9.0': ['items'], unreleased: ['size'] }, members: { '1.9.0': ['items.label', 'model', 'on:change', 'snippet:tab'], unreleased: ['items.badge'] } },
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
	assert.deepEqual(indexed.UITabs.members['2.1.0'], ['items.badge'])
})

const manifest = { name: '@meekojs/ui', version: '2.0.0', exports: { '.': {}, './runtime': {}, './editor': {}, './package.json': '', './api.json': '' } }
const metadata = { UITabs: { group: 'navigation', summary: 'Tabs' }, UINew: { group: 'forms', summary: 'New' } }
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
			['@meekojs/ui/editor', 'module', 'unreleased'],
			['UINew', 'component', 'unreleased'],
			['UITabs', 'component', '1.9.0'],
		],
	)
	assert.deepEqual(catalog.pieces.at(-1), { id: 'UITabs', kind: 'component', audience: 'app', since: '1.9.0', summary: 'Tabs', guide: 'ui-components#UITabs' })
})

test('the API of a component joins its sources, its metadata and the versions later than its own', () => {
	const { UITabs } = packageApi({ UITabs: tabs, UINew: { ...tabs, props: [], models: [], snippets: [], events: [], module: '@meekojs/ui/new' } }, metadata, since).components
	assert.deepEqual([UITabs.group, UITabs.summary, UITabs.since, UITabs.parts, UITabs.attributes], ['navigation', 'Tabs', '1.9.0', [{ name: 'base', class: 'ui-tabs' }], true])
	assert.deepEqual(UITabs.props.slice(0, 2), [
		{ name: 'items', type: 'readonly UITab[]', description: 'Las pestañas.', required: true, control: 'none', shape: '{label, badge?}[]' },
		{ name: 'size', type: 'sm | md', description: 'El tamaño.', default: 'md', since: 'unreleased', control: 'select', options: ['sm', 'md'] },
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
		tabs.props.length + tabs.models.length + tabs.snippets.length + tabs.events.length + tabs.parts.length,
	)
})

const problemCases = [
	['a component without metadata', ['UIBox', 'UINew'], { UIBox: { group: 'forms', summary: 'Box' } }, ['UINew has no entry in file.json']],
	['metadata of a component that is gone', ['UIBox'], { UIBox: { group: 'forms', summary: 'Box' }, UIOld: { group: 'forms', summary: 'Old' } }, ['file.json describes UIOld, which no longer exists']],
	['an empty summary', ['UIBox'], { UIBox: { group: 'forms', summary: ' ' } }, ['UIBox has an empty summary in file.json']],
	['an unknown group', ['UIBox'], { UIBox: { group: 'nope', summary: 'Box' } }, ['UIBox has the unknown group "nope" in file.json (use structure, actions, forms, navigation, data, feedback, conversation)']],
	['an entry of exports, which has no group', ['./theme'], { './theme': { summary: 'The recipes.' } }, []],
]

for (const [name, names, entries, expected] of problemCases) {
	test(`the metadata is compared with the sources: ${name}`, () => {
		assert.deepEqual(metadataProblems(names, entries, 'file.json'), expected)
	})
}

const boxInfo = parseInfo(
	`export default {
	group: 'data',
	summary: 'Box',
	/** \`class\` llega a la caja. */
	defaults: ['size'],
} satisfies ComponentInfo<UIBoxProps<object>>`,
	'public/Box',
)
const boxProps = [{ name: 'class' }, { name: 'size', options: ['sm', 'md'] }]

test('an info.ts gives the metadata of its component, the type of its props and the JSDoc of its defaults', () => {
	assert.deepEqual(boxInfo, { folder: 'public/Box', group: 'data', summary: 'Box', propsType: 'UIBoxProps<object>', defaults: ['size'], defaultsDoc: '/** `class` llega a la caja. */' })
})

test('ui.defaults has a typed key for each component with defaults, without class if the component has none', () => {
	const infos = { UIBox: boxInfo, UINote: { folder: 'public/Note', propsType: 'UINoteProps', defaults: [] }, UIPlain: { folder: 'public/Plain', propsType: 'UIPlainProps' } }
	const types = defaultsTypes(infos, { UIBox: { props: boxProps }, UINote: { props: [] }, UIPlain: { props: [] } })
	assert.match(types, /^import type \{ UIBoxProps \} from '\.\.\/components\/public\/Box\/types'$/m)
	assert.match(types, /\t\/\*\* `class` llega a la caja\. \*\/\n\treadonly box\?: UIComponentDefaults<UIBoxProps<object>, 'size'>\n/)
	assert.match(types, /\treadonly note\?: Omit<UIComponentDefaults<UINoteProps>, 'class'>\n/)
	assert.doesNotMatch(types, /plain/i)
	assert.match(defaultProps(infos), /\{\n\tbox: \['size'\],\n\tnote: \[\],\n\}/)
})

test('a default that is not a prop with a list of values fails the generation', () => {
	assert.deepEqual(defaultsProblems({ UIBox: { ...boxInfo, defaults: ['size', 'title'] } }, { UIBox: { props: [...boxProps, { name: 'title' }] } }), ['UIBox: `defaults` of its info.ts has title, which is not a prop with a list of values'])
})

test('the key of a component in ui.defaults is its name in camelCase, with an acronym as a word', () => {
	assert.deepEqual(['UICard', 'UIBarList', 'UIInputOTP'].map(defaultsKey), ['card', 'barList', 'inputOtp'])
})

test('a types.ts publishes what it exports, also from another file, except what is @internal', () => {
	assert.deepEqual(publicTypes("export type { Mode }\nexport interface UIBoxProps {}\n/** @internal */\nexport type BoxState = 'on'\ntype Own = string\n"), ['Mode', 'UIBoxProps'])
})
