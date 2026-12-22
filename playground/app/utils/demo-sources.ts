const modules: Record<string, unknown> = import.meta.glob('../demos/*.meeko', { eager: true, query: '?raw', import: 'default' })

/** The source of each demo, for the code of a combination. */
export const demoSources: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(modules).map(([path, value]) => [path.slice(path.lastIndexOf('/') + 1, -'.meeko'.length), value as string]))
