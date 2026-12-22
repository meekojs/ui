import { fileURLToPath, pathToFileURL } from 'node:url'

/*
 * The installed `@meekojs/meeko`: the only place that knows where its files are. A test imports a public entry by its
 * name (`@meekojs/meeko/compiler`) and an internal module with {@link importMeeko}, which shares the instances of the
 * entries.
 */

const dist = import.meta.resolve('@meekojs/meeko')

/** The URL of a module of its build, by its path from `dist/`. */
export const meekoUrl = (path) => new URL(path, dist).href

/** An internal module of its build, by its path from `dist/`. */
export const importMeeko = (path) => import(meekoUrl(path))

/** Its folder, to link it in the `node_modules` of a fixture. */
export const meekoRoot = fileURLToPath(new URL('..', dist))

/** Its command, to run it with `process.execPath`. */
export const meekoCli = fileURLToPath(meekoUrl('cli.js'))

/** The folder of the Vite it works with, to link it in a fixture. */
export const viteRoot = fileURLToPath(new URL('.', import.meta.resolve('vite/package.json')))

/** The folder of `@meekojs/i18n`, to link it in a fixture. */
export const i18nRoot = fileURLToPath(new URL('..', import.meta.resolve('@meekojs/i18n')))

/** The TypeScript compiler of this package, to run it with `process.execPath`. */
export const tsc = fileURLToPath(new URL('bin/tsc', import.meta.resolve('typescript/package.json')))

/** Imports Vite as a fixture that links it does. */
export const importVite = () => import(pathToFileURL(`${viteRoot}/dist/node/index.js`).href)
