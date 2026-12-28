import { onMounted, signal } from '@meekojs/meeko'
/**
 * The time zone where the browser is. The server does not know it: the page is written with the hours of UTC, and they are
 * corrected once it is there.
 */
export const useLocalZone = () => {
	const zone = signal('UTC')

	onMounted(() => {
		zone.value = Intl.DateTimeFormat().resolvedOptions().timeZone
	})

	return zone
}
