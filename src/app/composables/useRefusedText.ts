import type { ReadonlySignal } from '@meekojs/meeko'

import { effect, onMounted } from '@meekojs/meeko'

interface Refusal {
	/** Leaves the text as the value says. */
	forget: () => void
	input: () => HTMLInputElement | undefined
	/** What is wrong with the text, when it does not give a value. */
	refused: ReadonlySignal<string | undefined>
	/** Says it, although it is still being written. */
	show: () => void
}

/**
 * A text that gives no value: its form is not sent, as the browser does with an `<input type="number">`. The value is the
 * same as that of an empty field, so nobody else would notice.
 */
export const useRefusedText = ({ forget, input, refused, show }: Refusal) => {
	effect(() => input()?.setCustomValidity(refused.value ?? ''))

	onMounted(() => {
		// `useForm` with a schema turns off the validation of the browser, and would send it. Out of sight it does not stop
		// anything: nobody could correct it.
		const stop = (event: SubmitEvent) => {
			const element = input()
			if (!element?.validity.customError || !element.willValidate || event.target !== element.form) return
			if (event.submitter instanceof HTMLButtonElement && event.submitter.formNoValidate) return
			if (!element.checkVisibility({ visibilityProperty: true })) return
			event.preventDefault()
			event.stopImmediatePropagation()
			show()
			element.focus()
		}
		// Who opens the dialog again would find the text of the one before.
		const close = ({ target }: Event) => {
			if (refused.value !== undefined && target instanceof HTMLDialogElement && target.contains(input() ?? null)) forget()
		}
		document.addEventListener('submit', stop, true)
		document.addEventListener('close', close, true)
		return () => {
			document.removeEventListener('submit', stop, true)
			document.removeEventListener('close', close, true)
		}
	})
}
