import type { Signal } from '@meekojs/meeko'

import { writableComputed } from '@meekojs/meeko'

import type { UIFormField } from '../types/ui'

/** The value of a control: that of its field of `useForm`, or its own model without one. While the field has none, that of the model too, which is empty. */
export const useFieldValue = <T>(field: () => UIFormField<NoInfer<T>> | undefined, model: Signal<T>): Signal<T> =>
	writableComputed(
		() => {
			const own = field()?.value.value
			return own === undefined ? model.value : own
		},
		(next) => {
			const own: { value: T | undefined } = field()?.value ?? model
			own.value = next
		},
	)
