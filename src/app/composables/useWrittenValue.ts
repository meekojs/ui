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

interface Options<T> extends WrittenFormat<T> {
	/** What to say of a text that is not a value. It stays on leaving: erasing it would lose it without a word. */
	refuse?: (text: string, value: T) => string | undefined
}

/**
 * The text of a control whose value is written in many ways, such as a date or a number. The value follows what is written,
 * and the text stays as it is until `finish`, when it is written as the others.
 */
export const useWrittenValue = <T>(value: Signal<T>, { check, format, mask = (text) => text, parse, refuse }: Options<T>) => {
	/** With the value it gave: once it is another one, somebody else changed it, and this is no longer what it says. */
	const draft = signal<undefined | { text: string; value: T }>(undefined)

	const written = computed(() => (draft.value && Object.is(draft.value.value, value.value) ? draft.value.text : undefined))

	const refused = computed(() => (draft.value && written.value !== undefined ? refuse?.(draft.value.text, draft.value.value) : undefined))

	const mistake = computed(() => refused.value ?? check(value.value))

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
		if (refused.value === undefined) draft.value = undefined
		else wasWrong.value = true
	}

	/**
	 * What was written no longer counts, although the value is the same: it was already empty when it was emptied. The value
	 * is given again, for whoever keeps apart what is not understood.
	 */
	const forget = () => {
		const given = written.value === undefined ? undefined : draft.value
		draft.value = undefined
		wasWrong.value = false
		if (given) value.value = given.value
	}

	return { finish, forget, problem, refused, text }
}
