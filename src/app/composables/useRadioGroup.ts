import type { ReadonlySignal, Signal } from '@meekojs/meeko'
import type { FormField } from '@meekojs/meeko/framework'

import { writableComputed } from '@meekojs/meeko'

import type { UIOption, UIOptionValue } from '../types/ui'

import { textOfValue, valueOfText } from '../utils/choices'
import { useFieldValue } from './useFieldValue'

interface RadioGroupOptions<T extends UIOptionValue, Value> {
	field: () => FormField<Value> | undefined
	model: Signal<Value>
	options: () => readonly UIOption<T>[]
}

/** What UIRadioGroup and UISegmentedControl share: the value of some radios of the browser, and their focus. `root` is their UIField. */
export const useRadioGroup = <T extends UIOptionValue, Value extends UIOptionValue>(root: ReadonlySignal<null | { find: () => HTMLElement | null }>, { field, model, options }: RadioGroupOptions<T, Value>) => {
	const value = useFieldValue(field, model)

	/** The browser only knows texts. */
	const text = writableComputed(
		() => textOfValue(value.value),
		(next) => (value.value = valueOfText(options(), next) as UIOptionValue as Value),
	)

	return {
		/** To the chosen one, or to the first that can be. */
		focus: () => {
			const group = root.value?.find()
			const radio = group?.querySelector<HTMLElement>(':checked:enabled') ?? group?.querySelector<HTMLElement>('input:enabled')
			radio?.focus()
		},
		/** The browser already marked it: if the value did not change, it goes back to what it was. */
		keepValue: (event: Event) => {
			for (const radio of (event.currentTarget as Element).querySelectorAll<HTMLInputElement>('input')) radio.checked = radio.value === text.value
		},
		text,
	}
}
