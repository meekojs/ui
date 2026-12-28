import { onMounted } from '@meekojs/meeko'
/** Whether what is being dragged are files, and not a text or a link. */
export const dragsFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files'))

/**
 * Keeps the page while there is a place to drop files in it: dropped out of that place, the browser would open the file and
 * leave, with all that was written.
 */
export const useKeepPageOnDrop = () => {
	const keep = (event: DragEvent) => {
		// The page has another place for files.
		if (event.defaultPrevented) return
		if (!dragsFiles(event) || (event.target instanceof Element && event.target.matches('[type="file"]:enabled'))) return
		event.preventDefault()
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'none'
	}

	onMounted(() => {
		window.addEventListener('dragover', keep)
		window.addEventListener('drop', keep)
		return () => {
			window.removeEventListener('dragover', keep)
			window.removeEventListener('drop', keep)
		}
	})
}
