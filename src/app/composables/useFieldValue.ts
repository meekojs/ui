import type { Signal } from '@meekojs/meeko'
import type { FormField } from '@meekojs/meeko/framework'

import { writableComputed } from '@meekojs/meeko'

/** The value of a control: that of its field of `useForm`, or its own model without one. */
export const useFieldValue = <T>(field: () => FormField<T> | undefined, model: Signal<T>): Signal<T> =>
	writableComputed(
		() => (field()?.value ?? model).value,
		(next) => ((field()?.value ?? model).value = next),
	)
