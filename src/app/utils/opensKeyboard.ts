/** The types of <input> that are pressed, or chosen in something of the browser that is not the keyboard. */
const PRESSED = new Set(['button', 'checkbox', 'color', 'date', 'datetime-local', 'file', 'hidden', 'image', 'month', 'radio', 'range', 'reset', 'submit', 'time', 'week'])

/** Whether a phone brings out its keyboard when it has the focus. */
export const opensKeyboard = (element: Element) => {
	if (element instanceof HTMLTextAreaElement) return !element.readOnly
	if (element instanceof HTMLInputElement) return !element.readOnly && element.inputMode !== 'none' && !PRESSED.has(element.type)
	return element instanceof HTMLElement && element.isContentEditable
}
