import type { ContextKey } from '@meekojs/meeko'

import { inject, provide } from '@meekojs/meeko'

// Not a plain symbol: a reload of this file while developing would leave the items without their group.
const key = Symbol.for('ui-accordion') as ContextKey<string | undefined>

/** For UIAccordion: the `name` of its items. The browser only leaves open one of those that share it. */
export const provideAccordionName = (name: string | undefined) => provide(key, name)

/** For UIAccordionItem: the name of its group, if it is in one that has it. What is inside the item is not of the group. */
export const useAccordionName = () => {
	let name: string | undefined
	try {
		name = inject(key)
	} catch {
		// Alone, there is no group to be part of.
	}
	provideAccordionName(undefined)
	return name
}
