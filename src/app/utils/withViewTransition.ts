import { isTooLargeToAnimate } from '@meekojs/meeko'

/**
 * Applies a change of the page inside a view transition. It is applied without one, and nothing is returned, in a browser
 * that has none, for who asked for less motion, in a hidden tab and in a page too large to animate. The CSS of
 * viewTransition.css says how each `type` moves.
 */
export const withViewTransition = (update: () => void, type?: 'sort' | 'theme'): undefined | ViewTransition => {
	const isAnimated = 'startViewTransition' in document && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches && !isTooLargeToAnimate()
	if (!isAnimated) {
		update()
		return undefined
	}
	const transition = document.startViewTransition(update)
	if (type) transition.types?.add(type)
	// Skipped halfway, the change is there anyway: it is not an error of the page.
	transition.ready.catch(() => {})
	return transition
}
