/**
 * Call it on the first click of a button. If that click moves the page, as the errors of a form do, the next ones of a
 * double or triple click fall on the text that took its place, and would select it.
 */
export const keepSelection = () => {
	const press = (event: MouseEvent) => {
		if (event.detail > 1) event.preventDefault()
		else document.removeEventListener('mousedown', press)
	}
	document.addEventListener('mousedown', press)
}
