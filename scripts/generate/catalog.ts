import type { Manifest } from './files.ts'
import type { ComponentMetadata } from './metadata.ts'
import type { SinceIndex } from './since.ts'

import { newSince, releasedSince } from './files.ts'
import { modules, publicEntries } from './metadata.ts'

/*
 * catalog.json: what the package offers, one line per entry of `exports` and per component, which an agent or a project
 * reads without opening the documentation. The version of an entry comes from the stored file, as in since.ts.
 */

/** One line of the manifest. The keys are in the order the file writes them. */
export interface CatalogPiece {
	/** `@meekojs/ui/theme` for a module, `UIButton` for a component. */
	readonly id: string
	readonly kind: 'component' | 'module'
	readonly audience: 'app'
	/** The version of the package that added it, or `unreleased`. */
	readonly since: string
	readonly summary: string
	readonly guide?: string
}

/** The contents of catalog.json. */
export interface PackageCatalog {
	readonly version: string
	readonly pieces: readonly CatalogPiece[]
}

/** The guide of the public MCP server that covers the components: it reads each one as a section. */
const componentsGuide = 'ui-components'

/** The manifest of the package from its `exports`, what is written by hand about them, the versions of its components and the stored manifest. */
export function packageCatalog({ name, version, exports }: Manifest, components: Readonly<Record<string, ComponentMetadata>>, since: SinceIndex, stored: PackageCatalog): PackageCatalog {
	const entries = new Set(publicEntries(exports))
	const known = new Map(stored.pieces.map((piece) => [piece.id, piece.since]))
	const modulePieces = Object.entries(modules)
		.filter(([entry]) => entries.has(entry))
		.map(([entry, { summary, guide }]): CatalogPiece => {
			const id = entry === '.' ? name : `${name}/${entry.slice(2)}`
			return { id, kind: 'module', audience: 'app', since: releasedSince(known.get(id) ?? newSince(stored.version, version), stored.version, version), summary, ...(guide ? { guide } : {}) }
		})
	const componentPieces = Object.entries(since.components).map(([id, component]): CatalogPiece => ({ id, kind: 'component', audience: 'app', since: component.since, summary: components[id]!.summary, guide: `${componentsGuide}#${id}` }))
	return { version, pieces: [...modulePieces, ...componentPieces] }
}

/** The text of catalog.json: one line per piece, so a change is easy to review. */
export function catalogText({ version, pieces }: PackageCatalog): string {
	const line = (piece: CatalogPiece): string =>
		`\t\t{ ${Object.entries(piece)
			.map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`)
			.join(', ')} }`
	return `{\n\t"version": ${JSON.stringify(version)},\n\t"pieces": [\n${pieces.map(line).join(',\n')}\n\t]\n}\n`
}
