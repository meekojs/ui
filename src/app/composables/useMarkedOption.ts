import type { ReadonlySignal } from '@meekojs/meeko'

import { computed, signal } from '@meekojs/meeko'

import type { UIOption, UIOptionValue } from '../types/ui'

/**
 * The marked option of a list whose search keeps the focus: the arrows and the pointer move it. `enabled` are those that
 * can be chosen, in the order they are seen, and `fallback` says which one is marked while they did not go to any.
 */
export const useMarkedOption = <Option extends UIOption<UIOptionValue>>(enabled: ReadonlySignal<readonly Option[]>, idOf: (option: Option) => string, fallback: () => Option | undefined = () => undefined) => {
	/** The option that the arrows or the pointer went to. */
	const pointed = signal<UIOptionValue | undefined>(undefined)

	const active = computed(() => enabled.value.find((option) => option.value === pointed.value) ?? fallback())

	const activeId = computed(() => active.value && idOf(active.value))

	const activeElement = () => (activeId.value === undefined ? null : document.getElementById(activeId.value))

	const showActive = () => activeElement()?.scrollIntoView({ block: 'nearest' })

	const move = (step: -1 | 1) => {
		const index = enabled.value.findIndex((option) => option === active.value)
		// Without a marked one, it starts from the end that the arrow comes from.
		const next = index < 0 ? Math.min(step, 0) : (index + step) % enabled.value.length
		pointed.value = enabled.value.at(next)?.value
		showActive()
	}

	/** The `on:pointermove` of the list. A finger that scrolls it does not mark. */
	const point = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse') return
		const element = (event.target as Element).closest('[role="option"]')
		const option = element && enabled.value.find((candidate) => idOf(candidate) === element.id)
		if (option) pointed.value = option.value
	}

	return { active, activeElement, activeId, move, point, pointed, showActive }
}
