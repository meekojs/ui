import type { ReadonlySignal } from '@meekojs/meeko'

import type { KeyBinding } from './useKeydown'

import { simplify } from '../utils/matchesText'
import { useMoveFocus } from './useMoveFocus'

/** After a pause this long, a letter starts another search. */
const SEARCH_PAUSE = 500

/**
 * The keys of a list whose options take the focus, such as a menu or a select, for `useKeydown`: the arrows, Home, End
 * and writing how an option starts. `option` and `onMove` are those of `useMoveFocus`.
 */
export const useListKeys = (list: ReadonlySignal<HTMLElement | null>, option: string, onMove?: (item: HTMLElement) => void) => {
	const { isOwn, move, toFirst, toLast, toNext, toPrevious } = useMoveFocus(list, option, onMove)

	let search = ''

	let searchedAt = -Infinity

	const optionOf = (event: Event) => (event.target as Element).closest<HTMLElement>(option) ?? undefined

	const isSearching = (event: KeyboardEvent) => event.timeStamp - searchedAt < SEARCH_PAUSE

	// The space chooses, unless it is one of the text.
	const isText = (event: KeyboardEvent) => event.key.length === 1 && (event.key !== ' ' || isSearching(event)) && isOwn(event.target as Element)

	const searchText = (event: KeyboardEvent) => {
		const letter = simplify(event.key)
		search = isSearching(event) ? search + letter : letter
		searchedAt = event.timeStamp
		// The same letter again goes to the next option that starts with it.
		const isRepeated = [...search].every((character) => character === letter)
		const text = isRepeated ? letter : search
		move((items, index) => {
			const start = isRepeated ? index + 1 : Math.max(index, 0)
			return [...items.slice(start), ...items.slice(0, start)].find((item) => simplify(item.textContent.trim()).startsWith(text))
		})
	}

	const listKeys: readonly KeyBinding[] = [
		{ handler: toNext, keys: ['ArrowDown'] },
		{ handler: toPrevious, keys: ['ArrowUp'] },
		{ handler: toFirst, keys: ['Home', 'PageUp'] },
		{ handler: toLast, keys: ['End', 'PageDown'] },
		{ handler: searchText, keys: isText },
	]

	/** When the list itself takes the focus: it goes on to the chosen option or, from the keyboard, to the first one. */
	const enter = (chosen?: HTMLElement) => {
		const focusVisible = list.value?.matches(':focus-visible') ?? false
		const item = chosen ?? (focusVisible ? list.value?.querySelector<HTMLElement>(option) : undefined)
		item?.focus({ focusVisible })
	}

	return { enter, isOwn, listKeys, optionOf }
}
