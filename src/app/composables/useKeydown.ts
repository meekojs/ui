export interface KeyBinding {
	/** What it does. The browser does nothing else with the key, unless `preventDefault` is `false`. */
	handler: (event: KeyboardEvent) => void
	/** The keys, as `event.key` names them, or which ones, when they cannot be listed. */
	keys: ((event: KeyboardEvent) => boolean) | readonly string[]
	preventDefault?: boolean
}

const matches = ({ keys }: KeyBinding, event: KeyboardEvent) => (typeof keys === 'function' ? keys(event) : keys.includes(event.key))

/**
 * The `on:keydown` of an element, from a list of keys and what each one does: the first that matches wins. It leaves
 * alone the shortcuts of the browser, a text that is still being composed and what something inside already handled.
 */
export const useKeydown = (bindings: readonly KeyBinding[]) => (event: KeyboardEvent) => {
	// Filling in a field, Chrome sends one that is of no key.
	if (!('key' in event)) return
	if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return
	const binding = bindings.find((candidate) => matches(candidate, event))
	if (!binding) return
	if (binding.preventDefault !== false) event.preventDefault()
	binding.handler(event)
}
