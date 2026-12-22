import { existsSync, readFileSync } from 'node:fs'

import { root } from './sources.ts'

/** The versions that a symbol can have: a release of the package, or the next one. */
export const unreleased = 'unreleased'

export interface Manifest {
	readonly name: string
	readonly version: string
	readonly exports: Readonly<Record<string, unknown>>
}

/** The text of a file of the repository; `undefined` when it does not exist. */
export const readText = (path: string): string | undefined => (existsSync(`${root}/${path}`) ? readFileSync(`${root}/${path}`, 'utf8') : undefined)

export function readJson<T>(path: string): T {
	const text = readText(path)
	if (text === undefined) throw new Error(`${path} does not exist: restore it from Git, it holds the version of what each release added`)
	return JSON.parse(text) as T
}

/**
 * The version that a stored one becomes when the files are written for `version`: what had none is of the release that
 * raises the version of the package.
 */
export const releasedSince = (since: string, storedVersion: string, version: string): string => (since === unreleased && storedVersion !== version ? version : since)

/** The version of what no stored file knows: of the release that raises the version of the package, or of the next one. */
export const newSince = (storedVersion: string, version: string): string => (storedVersion === version ? unreleased : version)
