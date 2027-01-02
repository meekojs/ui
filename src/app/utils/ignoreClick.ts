const ignore = (click: Event) => {
	click.preventDefault()
	click.stopPropagation()
}

/**
 * At the end of a drag, in its `pointerup`: what was dragged is not being pressed, and the click that comes now is lost.
 * One that ends before, with the button still held (`isHeld`), waits until it is let go.
 */
export const ignoreClick = (isHeld = false) => {
	const listeners = new AbortController()
	const on = (type: 'click' | 'pointercancel' | 'pointerdown' | 'pointerup', run: (event: Event) => void) => window.addEventListener(type, run, { capture: true, signal: listeners.signal })
	const stop = () => setTimeout(() => listeners.abort())
	on('click', ignore)
	if (!isHeld) return void stop()
	on('pointerup', stop)
	on('pointercancel', stop)
	// It was let go where the page could not hear it, and this is another press.
	on('pointerdown', (event) => (event as PointerEvent).isPrimary && listeners.abort())
}
