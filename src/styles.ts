import { readFileSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

/** Lo mínimo que este módulo lee de un plugin de Vite: Meeko los pasa tal cual a Vite. */
type VitePlugin = Record<string, unknown> & { readonly name: string }

/** Prefijo de los plugins que devuelve `@tailwindcss/vite`. */
const tailwindPrefix = '@tailwindcss/vite:'

/** Las claves de un plugin que no son hooks y se copian sin envolver. */
const passive = new Set(['name', 'enforce', 'apply', 'api'])

/** Un `@import` de Tailwind o de su puente con UI, con comillas o `url()`. */
const tailwindImport = /@import\s+(?:url\(\s*)?['"](?:tailwindcss|@meekojs\/ui)(?:\/tailwind[^'"]*)?['"]/

/** Si una hoja importa Tailwind, para avisar a una aplicación que lo usa sin tener instalado su plugin de Vite. */
export const importsTailwind = (css: string): boolean => tailwindImport.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))

/** Si la aplicación tiene `@tailwindcss/vite`, que es opcional para este paquete. */
export function hasTailwind(): boolean {
	try {
		import.meta.resolve('@tailwindcss/vite')
		return true
	} catch {
		return false
	}
}

/**
 * Envuelve los plugins de `@tailwindcss/vite` para que se aparten cuando la aplicación, u otro módulo,
 * ya registra su propio `@tailwindcss/vite`: la hoja se compila una sola vez. Cada configuración
 * resuelta de Vite lo decide de nuevo; mientras están apartados, sus hooks no hacen nada.
 *
 * @param plugins - Los plugins de una llamada a `tailwindcss()` de `@tailwindcss/vite`.
 * @returns Copias de esos plugins con el mismo nombre, orden y hooks.
 */
export function guardTailwind(plugins: readonly VitePlugin[]): VitePlugin[] {
	const own = new WeakSet<object>()
	let active = true
	const guarded = (hook: (...args: unknown[]) => unknown) =>
		function (this: unknown, ...args: unknown[]): unknown {
			return active ? hook.apply(this, args) : undefined
		}
	return plugins.map((plugin) => {
		const copy: VitePlugin = { name: plugin.name }
		for (const [key, hook] of Object.entries(plugin)) {
			if (passive.has(key)) copy[key] = hook
			else if (key === 'configResolved' && typeof hook === 'function')
				copy[key] = function (this: unknown, config: { readonly plugins?: readonly { readonly name?: unknown }[] }) {
					// Another instance of @tailwindcss/vite in the same configuration compiles the sheets instead.
					active = !config.plugins?.some((other) => typeof other.name === 'string' && other.name.startsWith(tailwindPrefix) && !own.has(other))
					return active ? (hook as (...args: unknown[]) => unknown).call(this, config) : undefined
				}
			else if (typeof hook === 'function') copy[key] = guarded(hook as (...args: unknown[]) => unknown)
			else if (hook && typeof hook === 'object' && typeof (hook as { handler?: unknown }).handler === 'function') copy[key] = { ...hook, handler: guarded((hook as { handler: (...args: unknown[]) => unknown }).handler) }
			else copy[key] = hook
		}
		own.add(copy)
		return copy
	})
}

/** Un hook `transform` de Vite, escrito como objeto con su filtro. */
type TransformHook = { readonly handler: (this: unknown, code: string, id: string) => unknown }

/** Cuánto se espera el texto de una hoja leída vacía: más que los 50 ms en que Vite descarta los avisos repetidos de un archivo. */
const emptySheetWait = 100

/**
 * El texto de una hoja que Vite leyó vacía. Guardar un archivo lo vacía y después lo escribe: leído entre ambas
 * cosas, la página se queda sin estilos, porque Vite avisa del vaciado y descarta el aviso de la escritura.
 *
 * @returns El texto en cuanto llega al disco, o `undefined` si la hoja sigue vacía o no es un archivo CSS.
 */
async function writtenText(id: string): Promise<string | undefined> {
	const path = id.replace(/\?.*$/, '')
	if (!path.endsWith('.css')) return undefined
	const deadline = Date.now() + emptySheetWait
	for (;;) {
		const text = readText(path)
		if (text?.trim()) return text
		if (text === undefined || Date.now() >= deadline) return undefined
		await delay(5)
	}
}

/**
 * Los plugins de `@tailwindcss/vite`, sin perder un guardado en `meeko dev`. Tailwind decide si vuelve a
 * compilar una hoja por la fecha del archivo, no por el código que recibe: si un guardado llega entre la
 * lectura de Vite y esa consulta, anota la fecha nueva con el código anterior y el último guardado no se
 * ve hasta el siguiente. Aquí cada código distinto de una hoja estrena su instancia, que cuesta lo mismo
 * porque Tailwind ya rehace su compilador en cada cambio; con el mismo código se conserva, y sigue las
 * fechas de lo que la hoja importa. Una hoja leída a medio guardar se compila con su texto ({@link writtenText}).
 *
 * @param create - Crea una instancia: `tailwindcss()` de `@tailwindcss/vite`.
 */
function recompileOnChange(create: () => VitePlugin[]): VitePlugin[] {
	const sheets = new Map<string, { readonly code: string; readonly handler: Promise<TransformHook['handler']> }>()
	let config: unknown
	const compiler = async (name: string): Promise<TransformHook['handler']> => {
		const plugins = create()
		for (const { configResolved } of plugins) if (typeof configResolved === 'function') await configResolved(config)
		return (plugins.find((plugin) => plugin.name === name)!.transform as TransformHook).handler
	}
	return create().map((plugin) => {
		if (plugin.name === `${tailwindPrefix}scan`)
			return {
				...plugin,
				configResolved(resolved: unknown) {
					config = resolved
					sheets.clear()
					return (plugin.configResolved as (config: unknown) => unknown)(resolved)
				},
			}
		if (plugin.name !== `${tailwindPrefix}generate:serve`) return plugin
		return {
			...plugin,
			transform: {
				...(plugin.transform as TransformHook),
				async handler(this: { readonly environment?: { readonly name: string } }, read: string, id: string) {
					const written = read.trim() ? undefined : await writtenText(id)
					const code = written ?? read
					const key = `${this.environment?.name}:${id}`
					let sheet = sheets.get(key)
					if (sheet?.code !== code) sheets.set(key, (sheet = { code, handler: compiler(plugin.name) }))
					const compiled = await (await sheet!.handler).call(this, code, id)
					// Tailwind leaves a sheet without its syntax alone, and Vite would go on with the empty text.
					return compiled || written === undefined ? compiled : { code: written, map: null }
				},
			},
		}
	})
}

/**
 * Los plugins de `@tailwindcss/vite`, protegidos con {@link guardTailwind}, como una entrada de `plugins`
 * que Vite espera: el paquete y sus binarios nativos se cargan sólo cuando Vite resuelve una
 * configuración, no cuando otra herramienta (`meeko check`, el editor) carga los módulos.
 *
 * @returns Un thenable que Vite resuelve con instancias nuevas cada vez que lo espera.
 */
export function tailwindPlugins(): PromiseLike<VitePlugin[]> {
	return {
		then(resolve, reject) {
			return import('@tailwindcss/vite').then(({ default: tailwind }) => guardTailwind(recompileOnChange(() => tailwind() as unknown as VitePlugin[]))).then(resolve, reject)
		},
	}
}

/** Lee una hoja: su texto, o `undefined` si no existe o no se puede leer. */
function readText(path: string): string | undefined {
	try {
		return readFileSync(path, 'utf8')
	} catch {
		return undefined
	}
}

/** A path of a sheet to compare: absolute and with `/`, whichever the platform; a rooted one is kept as it is. */
export const sheetPath = (file: string): string => (isAbsolute(file) ? file : resolve(file)).replaceAll('\\', '/')
