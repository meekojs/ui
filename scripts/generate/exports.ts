import { generatedHeader, sourceFiles } from './files.ts'

/** The pieces that an app can use: the parts of them are in `internal/`. */
export const publicComponents = (): string[] => sourceFiles('src/app/components/*.meeko').map((file) => file.slice('src/app/components/'.length, -'.meeko'.length))

/** src/app/types/components.generated.ts: the props of each piece, `UIButtonProps`, for who writes a component around it. */
export const componentTypes = (): string =>
	`${generatedHeader}${publicComponents()
		.map((name) => `export type { __MeekoPropsOnly as ${name}Props } from '../components/${name}.meeko'\n`)
		.join('')}`
