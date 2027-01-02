const ignore = (click: Event) => {
	click.preventDefault()
	click.stopPropagation()
}

/** At the end of a drag, in its `pointerup`: what was dragged is not being pressed, and the click that comes now is lost. */
export const ignoreClick = () => {
	window.addEventListener('click', ignore, { capture: true })
	setTimeout(() => window.removeEventListener('click', ignore, { capture: true }))
}
