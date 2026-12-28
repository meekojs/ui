/** What the module of the package gives the pieces from the app. */
declare module 'virtual:meeko-ui-components' {
	import type { ComponentArgs, ComponentName, ResolvedComponent } from '@meekojs/meeko'

	export function resolveComponent<Name extends ComponentName>(...request: [name: Name, props: unknown] & ComponentArgs): Promise<ResolvedComponent<Name>>
}

declare module 'virtual:meeko-ui-icons' {
	import type { IconData } from '@meekojs/icon'

	export const icons: Readonly<Record<string, IconData>>
}
