import { effect, onCleanup } from '@meekojs/meeko'

/**
 * While something is being saved, the browser asks whoever closes the tab or loads the page again: it would be cut off. It
 * does not ask when it is the app that goes to another page, as after saving or without a session. A browser without the
 * Navigation API cannot tell them apart, and does not ask.
 */
export const useUnloadGuard = (active: () => boolean) =>
	effect(() => {
		if (!active() || typeof navigation === 'undefined') return
		let isApp = false
		// Closing the tab does not tell it, and what is behind a dialog cannot be pressed. Safari says that a person did what the
		// code does after a press, so that only counts for what the browser has a button for.
		const navigate = ({ destination, navigationType, userInitiated }: NavigateEvent) => {
			if (!destination.sameDocument) isApp = !userInitiated || navigationType === 'push' || navigationType === 'replace'
		}
		const unload = (event: BeforeUnloadEvent) => {
			if (!isApp) event.preventDefault()
		}
		navigation.addEventListener('navigate', navigate)
		window.addEventListener('beforeunload', unload)
		onCleanup(() => {
			navigation.removeEventListener('navigate', navigate)
			window.removeEventListener('beforeunload', unload)
		})
	})
