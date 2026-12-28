import { onMounted } from '@meekojs/meeko'
/** What the browser would do with the `command` of a button: the dialog hears it first, and can do it its own way. */
const run = (event: MouseEvent) => {
	const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[commandfor]:enabled') : null
	if (!button || event.defaultPrevented) return
	const dialog = document.getElementById(button.getAttribute('commandfor') ?? '')
	if (!(dialog instanceof HTMLDialogElement)) return
	const command = button.getAttribute('command')
	if (!dialog.dispatchEvent(Object.assign(new Event('command', { cancelable: true }), { command, source: button }))) return
	if (command === 'show-modal' && !dialog.open) dialog.showModal()
	if (command === 'close') dialog.close()
}

/** The buttons that open and close a dialog with `commandfor`, in what does not know it: Safari before 26.2 and Firefox before 144. */
export const useCommands = () => {
	onMounted(() => {
		if ('commandForElement' in HTMLButtonElement.prototype) return
		document.addEventListener('click', run)
		return () => document.removeEventListener('click', run)
	})
}
