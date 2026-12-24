/** The word of a component in its classes, its route and its files: `UIBarList` is `bar-list`. */
export const kebab = (name: string): string =>
	name
		.replace(/^UI/, '')
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
		.toLowerCase()

/** The key of a component in `ui.defaults`: `UIInputOTP` is `inputOtp`. */
export const defaultsKey = (name: string): string => kebab(name).replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
