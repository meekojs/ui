import type { ContextKey, Signal } from '@meekojs/meeko'

import { computed, inject, onCleanup, onMounted, provide, signal, untrack } from '@meekojs/meeko'

import type { UITableOfContentsItem } from '../types/ui'

/** A UISection of a UIPage: read when it is shown, so it follows its title. */
interface PageSection {
	readonly element: Element | null | undefined
	readonly item: UITableOfContentsItem | undefined
}

// Not a plain symbol: a reload of this file while developing would leave the sections without their page.
const key = Symbol.for('ui-page-sections') as ContextKey<Signal<readonly PageSection[]>>

/** For UIPage: its sections with an `id`, in the order of the page. They say it themselves, so there is no list to keep up to date. */
export const providePageSections = () => {
	const sections = signal<readonly PageSection[]>([])
	provide(key, sections)
	return computed(() => sections.value.flatMap(({ item }) => item ?? []))
}

/** For UISection: it is one of those of its page, if it is in one. */
export const usePageSection = (section: PageSection) => {
	let sections: Signal<readonly PageSection[]>
	try {
		sections = inject(key)
	} catch {
		// On its own, there is nobody to tell.
		return
	}
	const others = () => untrack(() => sections.value).filter((other) => other !== section)
	sections.value = [...others(), section]
	// One that shows up later goes to its place, and not to the end.
	onMounted(() => {
		const { element } = section
		if (!element) return
		const list = others()
		const next = list.findIndex((other) => other.element && element.compareDocumentPosition(other.element) & Node.DOCUMENT_POSITION_FOLLOWING)
		if (next !== -1) sections.value = [...list.slice(0, next), section, ...list.slice(next)]
	})
	// In the server each part is cleaned as soon as it is written, and the page would be left without them.
	if (typeof document !== 'undefined') onCleanup(() => (sections.value = others()))
}
