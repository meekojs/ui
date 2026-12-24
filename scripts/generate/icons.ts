import { generatedHeader } from './defaults.ts'
import { readJson } from './files.ts'

/*
 * src/app/lib/theme/icons.generated.ts: the drawings of the icons that the components paint, taken from Lucide in the format
 * of `@meekojs/icon`. They go inside the package, so an app needs neither the collection nor the module of the icons.
 */

/** The icons of the package, which are public (`UIIconName`), with the drawing of each one in Lucide. */
const icons = {
	arrowDown: 'arrow-down',
	arrowEnd: 'arrow-right',
	arrowStart: 'arrow-left',
	arrowUp: 'arrow-up',
	calendar: 'calendar',
	check: 'check',
	chevron: 'chevron-down',
	chevronDown: 'chevron-down',
	chevronEnd: 'chevron-right',
	chevronStart: 'chevron-left',
	chevronsEnd: 'chevrons-right',
	chevronsStart: 'chevrons-left',
	close: 'x',
	columns: 'columns-3',
	copy: 'copy',
	dots: 'ellipsis',
	external: 'external-link',
	eye: 'eye',
	eyeOff: 'eye-off',
	globe: 'globe',
	info: 'info',
	menu: 'menu',
	muted: 'bell-off',
	minus: 'minus',
	panelStart: 'panel-left',
	person: 'user',
	pin: 'pin',
	plus: 'plus',
	stop: 'square',
	sortBoth: 'chevrons-up-down',
	themeDark: 'moon',
	themeLight: 'sun',
	themeSystem: 'monitor',
	upload: 'upload',
}

/** The icons of <UIAttachment>: the kinds of file and its actions. */
const fileIcons = {
	archive: 'archive',
	audio: 'music',
	code: 'code',
	download: 'download',
	file: 'file',
	image: 'image',
	retry: 'rotate-ccw',
	sheet: 'file-spreadsheet',
	text: 'file-text',
	video: 'file-play',
}

/** The icon of <UICommandPalette>. */
const searchIcons = { search: 'search' }

interface Collection {
	readonly width: number
	readonly height: number
	readonly icons: Readonly<Record<string, { readonly body: string } | undefined>>
}

/** How Lucide draws its lines: `.ui-icon` says it with the tokens (styles/shared/visuals.css), and an attribute on the shape would win. */
const lineAttributes = / (?:fill="none"|stroke="currentColor"|stroke-(?:linecap="round"|linejoin="round"|width="2"))/g

function shapes(collection: Collection, name: string): string {
	const body = collection.icons[name]?.body
	if (body === undefined) throw new Error(`scripts/generate/icons.ts: Lucide has no icon "${name}"`)
	const drawn = body.replace(lineAttributes, '').replace(/^<g>(.*)<\/g>$/, '$1')
	if (/<g|fill=|stroke|'/.test(drawn)) throw new Error(`scripts/generate/icons.ts: "${name}" is not drawn with plain lines: ${drawn}`)
	return drawn
}

export function iconDrawings(): string {
	const collection = readJson<Collection>('node_modules/@iconify-json/lucide/icons.json')
	const viewBox = `0 0 ${collection.width} ${collection.height}`
	const registry = (names: Readonly<Record<string, string>>): string =>
		Object.entries(names)
			.map(([name, drawing]) => `\t${name}: ['${viewBox}', '${shapes(collection, drawing)}'],\n`)
			.join('')
	return `${generatedHeader}import type { IconData } from '@meekojs/icon'

/** The icons of the package, by name. */
export const icons = {\n${registry(icons)}} as const satisfies Record<string, IconData>

/** The icons of \`<UIAttachment>\`: the kinds of file and its actions. */
export const fileIcons = {\n${registry(fileIcons)}} as const satisfies Record<string, IconData>

/** The icon of \`<UICommandPalette>\`. */
export const searchIcons = {\n${registry(searchIcons)}} as const satisfies Record<string, IconData>
`
}
