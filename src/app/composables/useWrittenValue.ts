import type { Signal } from '@meekojs/meeko'

import { computed, signal, writableComputed } from '@meekojs/meeko'

import { maskAdded } from '../utils/maskAdded'

export interface WrittenFormat<T> {
	/** What is wrong with the value, if anything. */
	check: (value: T) => string | undefined
	format: (value: T) => string
	/** What it adds by itself while it is written, such as the bars of a date. */
	mask?: ((text: string) => string) | undefined
	parse: (text: string) => T
}

/**
 * The text of a control whose value is written in many ways, such as a date or a number. The value follows what is written,
 * and the text stays as it is until `finish`, when it is written as the others.
 */
export const useWrittenValue = <T>(value: Signal<T>, { check, format, mask = (text) => text, parse }: WrittenFormat<T>) => {
	/** With the value it gave: once it is another one, somebody else changed it, and this is no longer what it says. */
	const draft = signal<undefined | { text: string; value: T }>(undefined)

	const written = computed(() => (draft.value && Object.is(draft.value.value, value.value) ? draft.value.text : undefined))

	const mistake = computed(() => check(value.value))

	/** It was already wrong before writing: it says so until it is right, and nothing moves under it. */
	const wasWrong = signal(false)

	const text = writableComputed(
		() => written.value ?? format(value.value),
		(next) => {
			const masked = maskAdded(mask, written.value ?? format(value.value), next)
			if (written.value === undefined) wasWrong.value = mistake.value !== undefined
			draft.value = { text: masked, value: parse(masked) }
			value.value = draft.value.value
		},
	)

	/** Half written it is not wrong yet. */
	const problem = computed(() => (written.value === undefined || wasWrong.value ? mistake.value : undefined))

	const finish = () => {
		draft.value = undefined
	}

	return { finish, problem, text }
}
