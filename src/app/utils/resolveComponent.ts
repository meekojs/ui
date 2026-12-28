/// <reference path="../types/virtual.d.ts" />
import type { ComponentArgs, ComponentName, ResolvedComponent } from '@meekojs/meeko'

/**
 * A component of the app, by its name. The list of them is only in a build of Meeko, so it is asked for when it is
 * needed: `@meekojs/ui/runtime` can be loaded anywhere, such as in the tests of an app.
 */
export const resolveComponent = async <Name extends ComponentName>(...request: [name: Name, props: unknown] & ComponentArgs): Promise<ResolvedComponent<Name>> => {
	const registry = await import('virtual:meeko-ui-components')
	return registry.resolveComponent(...request)
}
