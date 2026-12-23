import { existsSync } from 'node:fs'

/** The sources, next to `dist/`: only the repository has them all, since the published package keeps just its sheets. */
export const sourceDir = new URL('../src/', import.meta.url)

/** Whether `meeko dev` can compile the components from their source. */
export const hasSource = (): boolean => existsSync(new URL('index.ts', sourceDir))
