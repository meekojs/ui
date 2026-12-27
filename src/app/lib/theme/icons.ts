import { icons } from './icons.generated'

export { fileIcons, icons, searchIcons } from './icons.generated'

/** The `d` of a `<path>` on the grid of 16 by 16: it starts with a moveto, `M` or `m`. */
export type IconPath = `${'M' | 'm'}${string}`

/** The name of an icon of a collection of `@meekojs/icon`, `lucide:pencil`: only the snippet `icon` of a component can paint it. */
export type IconReference = `${string}:${string}`

/** Whether `icon` names an icon of a collection (`lucide:pencil`): a `d` has no colon. */
export function isIconReference(icon: string): boolean {
	return icon.includes(':')
}

/** The shape of a stroke: a moveto, `M` or `m`, followed by a number (with or without sign or point) after optional spaces. */
const strokeShape = /^[Mm]\s*[-+.\d]/

/** Whether `icon` is the `d` of a `<path>` by its shape, so that a name that starts with `m` (`menuu`) is not one. */
export function isIconStroke(icon: string): boolean {
	return strokeShape.test(icon)
}

const warnedReferences = new Set<string>()

/**
 * What <Icon> paints for the `icon` of an item: the name of an icon of the package or a stroke (by its shape,
 * {@link isIconStroke}) goes as it is. Anything else, the name of a collection (`lucide:pencil`) or a misspelled one
 * (`pencil`), is neither, so it gives `undefined` (nothing is painted instead of a broken `<path>`) and, in development only
 * (`import.meta.env.DEV` of the bundler), a warning once per name. With the snippet `icon` the component does not call it:
 * the snippet paints.
 */
export function itemIcon(icon: string | undefined, component: string): string | undefined {
	if (icon === undefined || icon === '') return undefined
	if (Object.hasOwn(icons, icon) || isIconStroke(icon)) return icon
	if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV && !warnedReferences.has(icon)) {
		warnedReferences.add(icon)
		const hint = isIconReference(icon) ? 'the name of an icon of a collection' : 'neither the name of an icon of the package nor an SVG stroke'
		console.warn(`@meekojs/ui: the \`icon\` "${icon}" of a <${component}> item is ${hint}. Paint it in the \`icon\` snippet (<snippet name="icon" params="item"><UIIcon bind:name="item.icon" /></snippet>), use a name of the package or give a stroke of 16 by 16.`)
	}
	return undefined
}
