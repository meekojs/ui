import type { Signal } from '@meekojs/meeko'
import type { FormField } from '@meekojs/meeko/framework'

import { writableComputed } from '@meekojs/meeko'

import type { UIFormField } from '../types/ui'

/**
 * The value of a control: that of its field of `useForm`, or its own model without one. While the field has none, that of
 * the model too, which is empty. An empty text is saved as `null` in a field that was `null` before, or with `nullable`: the
 * schema of a field is not known here, so one that starts with a value has to say it.
 */
export function useFieldValue<T>(field: () => UIFormField<NoInfer<T>> | undefined, model: Signal<T>, nullable?: () => boolean | undefined): Signal<T>
// A model that does not say its whole type, such as `signal([])`, takes that of the field.
export function useFieldValue<T>(field: () => FormField<T> | undefined, model: Signal<T>, nullable?: () => boolean | undefined): Signal<T>
export function useFieldValue<T>(field: () => UIFormField<T> | undefined, model: Signal<T>, nullable?: () => boolean | undefined): Signal<T> {
	/** The name of the field that was `null`: a control can be given another one. */
	let nullField: string | undefined

	const read = () => {
		const current = field()
		const own = current?.value.value
		if (own === null) nullField = current?.name
		return own
	}

	return writableComputed(
		() => read() ?? model.value,
		(next) => {
			const current = field()
			if (!current) {
				model.value = next
				return
			}
			read()
			const isNull = next === '' && (nullable?.() || nullField === current.name)
			const own: { value: null | T | undefined } = current.value
			own.value = isNull ? null : next
		},
	)
}
