import { readFile } from 'node:fs/promises'

/** Where an example goes in the site of who copies it: the website at its root, and the rest beside it. */
const toSite = (text: string) => text.replaceAll('demo/site/', '').replaceAll('/demo/site', '/').replaceAll('demo/', '').replace('layouts/site.', 'layouts/default.')

/**
 * The code of an example as it is to be copied, and where: without what is only for the frames of the lab. Only for pages
 * with `render: 'prerender'`: the files are there when they are built, and not later.
 */
export const readLabFile = async (file: string) => {
	const source = await readFile(file, 'utf8')
	const code = source
		.replaceAll('\r\n', '\n')
		.replace(/\texport const route = definePage\(.*\)\n\n/, '')
		// It is the layout of every page that no other one asks for: that one does not say which.
		.replace("\tdefineLayout({ pages: ['demo/site/**'] })\n\n", '\n')
	return { code: toSite(code).trimEnd(), file: toSite(file) }
}

/** The screens of a group, each one with its code. */
export const readLabScreens = <Screen extends { file: string }>(screens: readonly Screen[]) => Promise.all(screens.map(async (screen) => ({ ...screen, ...(await readLabFile(screen.file)) })))
