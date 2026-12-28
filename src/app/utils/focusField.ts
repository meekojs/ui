const FOCUSABLE = 'input, select, textarea, button, [tabindex]'

/** The focus goes to the control of a field, from the `id` of its UIField. If it has several, to the one that is wrong, or the chosen one. */
export const focusField = (id: string) => {
	const field = document.getElementById(id)
	if (!field) return
	const wrong = field.querySelector('[aria-invalid="true"]')
	const candidates = [wrong, ...field.querySelectorAll(':checked'), ...(wrong ?? field).querySelectorAll(FOCUSABLE)]
	// One that is hidden or disabled does not take it.
	candidates.find((candidate) => {
		if (!(candidate instanceof HTMLElement)) return false
		candidate.focus()
		return document.activeElement === candidate
	})
}
