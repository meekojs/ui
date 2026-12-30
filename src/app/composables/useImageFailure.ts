import type { ReadonlySignal } from '@meekojs/meeko'

import { onMounted, signal } from '@meekojs/meeko'

const sourceOf = (image: HTMLImageElement) => image.getAttribute('src') ?? ''

/** Whether the photo of an `<img>` could not be shown, for who has something better than the broken one of the browser. */
export const useImageFailure = (image: ReadonlySignal<HTMLImageElement | null>) => {
	// Which one failed, and not whether one did: another `src` is tried again.
	const failed = signal('')

	// It may have failed before the hydration, with nobody listening yet. A drawing without a size has no width either, and
	// only one that is broken cannot be decoded.
	onMounted(() => {
		const element = image.value
		if (!element?.complete || element.naturalWidth > 0) return
		const source = sourceOf(element)
		element.decode().catch(() => (failed.value = source))
	})

	return {
		hasFailed: (src: string) => src === failed.value,
		onError: (event: { currentTarget: HTMLImageElement }) => {
			failed.value = sourceOf(event.currentTarget)
		},
		onLoad: () => {
			failed.value = ''
		},
	}
}
