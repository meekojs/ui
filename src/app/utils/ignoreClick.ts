/** After a drag, the browser still says that what was under the pointer was clicked: what is dragged is not being pressed. */
export const ignoreClick = () => {
	const ignore = (click: Event) => {
		click.preventDefault()
		click.stopPropagation()
	}
	window.addEventListener('click', ignore, { capture: true })
	setTimeout(() => window.removeEventListener('click', ignore, { capture: true }))
}
