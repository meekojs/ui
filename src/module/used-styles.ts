import { dirname } from 'node:path'

import { realFile } from './paths'

/** Lo que este módulo lee de un módulo del grafo de Rolldown. */
interface ModuleInfo {
	readonly importedIds: readonly string[]
	readonly dynamicallyImportedIds: readonly string[]
}

/** Lo que este módulo usa del contexto de un plugin durante el build. */
export interface ModuleGraph {
	/** Con `resolveDependencies` espera a que se resuelvan los imports del módulo; sin él, sus listas pueden llegar vacías. */
	load(options: { id: string; resolveDependencies: true }): Promise<ModuleInfo | null>
}

/** Los archivos de UI que se usan: su ruta sin extensión dentro del paquete (`app/components/public/Button/Index`). */
export type UsedFiles = ReadonlySet<string>

/** Lo que {@link usedFiles} necesita saber de la aplicación. */
export interface UsedStylesOptions {
	/** Los módulos de entrada del build del cliente. */
	readonly entries: readonly string[]
	/** El registro de `resolveComponent` (`.meeko/generated/components.ts`). */
	readonly registry: string
	/** Las carpetas del paquete con las mismas rutas dentro, `src/` y `dist/`, con barra final. */
	readonly packageFolders: readonly string[]
}

/**
 * Los archivos de UI que la aplicación alcanza, para dejar sólo sus estilos: los que importan las entradas del build y
 * los del registro de `resolveComponent`. Qué queda en el registro lo decide Meeko, que desde la 2.12.1 quita los
 * componentes de paquetes que nadie usa; aquí no se vuelve a decidir, para que un componente que llega al navegador
 * lleve siempre sus estilos. Con un Meeko anterior el registro los tiene todos, y la hoja se queda entera.
 *
 * Se llama mientras se transforma la hoja: los `.css` no se recorren, porque esperar a la propia hoja
 * bloquearía el build.
 *
 * @returns `undefined` si el grafo no dice qué importa el registro: entonces la hoja se deja entera.
 */
export async function usedFiles(graph: ModuleGraph, { entries, registry, packageFolders }: UsedStylesOptions): Promise<UsedFiles | undefined> {
	const folders = packageFolders.map((folder) => `${realFile(folder).replace(/\/$/, '')}/`)
	// The path that its imports resolve to: with another one, such as a link, the build would have a second registry.
	const registryId = realFile(registry)
	const registered = await graph.load({ id: registryId, resolveDependencies: true })
	// The registry always has some component, such as MeekoLink: without them the graph is not to be trusted, and the sheet stays whole.
	if (!registered?.dynamicallyImportedIds.length) return undefined

	const used = new Set<string>()
	const visited = new Set<string>()
	const visit = async (id: string): Promise<void> => {
		if (visited.has(id)) return
		visited.add(id)
		const file = realFile(id.replace(/[?#].*$/, ''))
		if (file.endsWith('.css')) return
		const info = await graph.load({ id, resolveDependencies: true })
		if (!info) return
		const folder = folders.find((candidate) => file.startsWith(candidate))
		if (folder) used.add(file.slice(folder.length).replace(/\.[^/]+$/, ''))
		await Promise.all([...info.importedIds, ...info.dynamicallyImportedIds].map(visit))
	}
	await Promise.all([...entries, registryId].map(visit))
	return used
}

/** Un `@import` del índice de hojas de los componentes, `@import '../components/public/Button/style.css';`: el grupo es su carpeta. */
const sheetImport = /^@import '\.\.\/(components\/[^']+)\/style\.css';\n/gm

/**
 * El índice de hojas de los componentes sin las de aquellos que no se usan: cuenta su `Index`, no
 * otro archivo de su carpeta, como su `logic.ts`. Una hoja importa las
 * de otros componentes que necesita, así que quitar su línea del índice no se las quita a quien las usa.
 */
export function usedSheets(index: string, used: UsedFiles): string {
	const folders = new Set(
		Array.from(used)
			.filter((path) => path.endsWith('/Index'))
			.map((path) => dirname(path)),
	)
	return index.replace(sheetImport, (line, folder: string) => (folders.has(`app/${folder}`) ? line : ''))
}
