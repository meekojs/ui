import type { Signal } from '@meekojs/meeko'

import { computed, writableComputed } from '@meekojs/meeko'
import { useSearchParam } from '@meekojs/meeko/framework'

/**
 * What a list is filtered by, and its page. They are in the address: they are still there after a reload, in a link that is
 * sent, and on coming back from one of its rows. With another filter the list is another one, seen from its first page.
 */
export const useSearchFilters = <Name extends string>(...names: readonly Name[]) => {
	const address = useSearchParam('page', '1', { shallow: true })

	const page = writableComputed(
		() => Number(address.value) || 1,
		(next) => {
			address.value = String(next)
		},
	)

	const filters = {} as Record<Name, Signal<string>>

	for (const name of names) {
		// They are always the same ones, in the same order: it is what the rule looks after.
		// eslint-disable-next-line meeko/rules-of-composables
		const param = useSearchParam(name, '', { shallow: true })
		filters[name] = writableComputed(
			() => param.value,
			(next) => {
				page.value = 1
				param.value = next
			},
		)
	}

	const isFiltered = computed(() => names.some((name) => filters[name].value !== ''))

	const clear = () => {
		for (const name of names) filters[name].value = ''
	}

	return { clear, filters, isFiltered, page }
}
