import { effect, onMounted, untrack } from '@meekojs/meeko'
interface AskMoreOptions {
	/** Whoever has the rows brings the others. */
	ask: () => void
	/** How many rows there are. */
	count: () => number
	/** What is at the end of the rows: they are asked for when it comes into sight. Without it, only by hand. */
	end: () => Element | null | undefined
	/** They are on their way. */
	loading: () => boolean
	/** How far before it, and in what it scrolls. */
	observer?: () => IntersectionObserverInit
}

/**
 * Asks for more rows on coming to the last one, and returns how to do it by hand. It asks again only once some have come: a
 * load that failed is not tried over and over.
 */
export const useAskMore = ({ ask, count, end, loading, observer: observerOptions }: AskMoreOptions) => {
	/** How many rows there were when more were asked for. */
	let asked = -1

	const askMore = () => {
		if (untrack(loading)) return
		asked = untrack(count)
		ask()
	}

	onMounted(() => {
		const observer = new IntersectionObserver((seen) => {
			if (seen.at(-1)?.isIntersecting) askMore()
		}, observerOptions?.())
		effect(() => {
			const element = end()
			const isBusy = loading()
			if (!element) {
				observer.disconnect()
				return
			}
			if (isBusy || count() === asked) return
			// Again, or it would say nothing of one that is still in sight.
			observer.unobserve(element)
			observer.observe(element)
		})
		return () => observer.disconnect()
	})

	return askMore
}
