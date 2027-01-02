import type { ComponentName, ComponentProps, ResolvedComponent } from '@meekojs/meeko'
import type { ContextKey, Signal } from '@meekojs/meeko'

import { effect, inject, onCleanup, onMounted, provide, signal, untrack } from '@meekojs/meeko'
import { useRoute } from '@meekojs/meeko/framework'

import type { UIConfirmOptions } from '../types/ui'

import { needsApp } from '../utils/needsApp'
import { resolveComponent } from '../utils/resolveComponent'

/** What can be opened from the code: the modals and drawers of the app, by the name of their file. */
export type ModalName = Exclude<Extract<ComponentName, `${'Drawer' | 'Modal'}${string}` | `${string}${'Drawer' | 'Modal'}`>, `UI${string}`>

// Not taken out of `ComponentArgs`: that reads the props of every component of the app to check one call.
type ModalArgs = { [Name in ModalName]: [name: Name, props: ComponentProps<Name>] }[ModalName]

type ModalContent =
	/** What `useConfirm` asks. */
	| { ask: UIConfirmOptions; type: 'confirm' }
	/** `waited` is for how long its code was waited for, in milliseconds, if it was. */
	| { component: ResolvedComponent<ModalName>; type: 'component'; waited: number | undefined }
	/** Its code is on its way. */
	| { load: () => Promise<ResolvedComponent<ModalName>>; type: 'wait' }

export interface ModalInstance<Result = undefined> {
	/** Gives the answer and closes, also with changes to save: it is for when they already are. */
	close: (result?: Result) => void
	/** As Escape: without an answer, and asking first if something would be lost. */
	dismiss: () => void
}

export interface ModalEntry extends ModalInstance<unknown> {
	content: ModalContent
	isClosed: Signal<boolean>
	/** Its dialog already has it: any other one in it is of its content, and opens on its own. */
	isTaken: boolean
	key: number
	/** Once it is out of sight. */
	remove: () => void
}

// Not a plain symbol: a reload of this file while developing would leave the open ones without theirs.
const entryKey = Symbol.for('ui-modal') as ContextKey<ModalEntry>

let lastKey = 0

// Of the whole app, as the toasts. A new one goes over the others instead of waiting for them: what is being done in the
// one below may need its answer. The browser keeps the order.
const entries = signal<readonly ModalEntry[]>([])

/** `undefined` when it closes without an answer. The focus goes back to `opener`. */
export const showModal = (content: ModalContent, opener?: Element | null) => {
	if (typeof window === 'undefined') throw new Error('A modal can only be opened in the browser')
	needsApp(content.type === 'confirm' ? 'useConfirm' : 'useModal')
	return new Promise<unknown>((answer) => {
		const isClosed = signal(false)
		const close = (result?: unknown) => {
			answer(result)
			isClosed.value = true
		}
		const remove = () => {
			answer(undefined)
			entries.value = entries.value.filter((other) => other !== entry)
			// The browser gives it back to what had it when the dialog opened, and that was in the one that waited for its code.
			if (document.activeElement === document.body && opener instanceof HTMLElement) opener.focus({ preventScroll: true })
		}
		const entry: ModalEntry = { close, content, dismiss: close, isClosed, isTaken: false, key: ++lastKey, remove }
		entries.value = [...entries.value, entry]
	})
}

const open = async <Result = undefined>(...args: ModalArgs): Promise<Result | undefined> => {
	const load = () => resolveComponent(...args) as Promise<ResolvedComponent<ModalName>>
	const opener = document.activeElement
	const first = load()
	// Its code is only new the first time. Then it opens at once, and there is nothing to wait for.
	const isHere = await Promise.race([
		first.then(
			() => true,
			() => false,
		),
		new Promise<false>((resolve) => setTimeout(resolve, 0, false)),
	])
	const start = performance.now()
	const component = isHere ? await first : ((await showModal({ load, type: 'wait' }, opener)) as ResolvedComponent<ModalName> | undefined)
	// It was closed before it came.
	if (!component) return undefined
	return (await showModal({ component, type: 'component', waited: isHere ? undefined : performance.now() - start }, opener)) as Result | undefined
}

/**
 * Opens a modal of `app/components` from the code, and waits for its answer:
 * `const client = await open<Client>('ClientModal', { taken })`. Its code comes the first time that it opens. For one of the
 * page that a button opens, `commandfor` is better: it works before the JavaScript.
 */
export const useModal = () => ({ open })

/** In what `useModal` opened, to answer: `const modal = useModalInstance<Client>()`, and `modal.close(client)`. */
export const useModalInstance = <Result = undefined>(): ModalInstance<Result> => {
	const entry = inject(entryKey)
	// Its dialog says how later, when it is there.
	return { close: entry.close, dismiss: () => entry.dismiss() }
}

/** For UIModalHost, which is in UIApp. */
export const useModalHost = () => entries

export const provideModal = (entry: ModalEntry) => provide(entryKey, entry)

/** For UIDialog: what `useModal` opened, if it is its dialog and not one of its content. */
const takeModal = () => {
	try {
		const entry = inject(entryKey)
		return entry.isTaken ? undefined : entry
	} catch {
		// It is of a page.
		return undefined
	}
}

/** For UIDialog: it opens and closes with what `useModal` opened. */
export const useModalDialog = (open: Signal<boolean>, dismiss: () => void) => {
	const route = useRoute()
	const entry = takeModal()
	if (!entry) return undefined
	entry.isTaken = true
	entry.dismiss = dismiss
	// It is set up twice, to write its HTML and to bring it to life.
	onCleanup(() => (entry.isTaken = false))
	onMounted(() => {
		const from = untrack(() => route.path.value)
		open.value = true
		// Also when it was about a page that is no longer there: it is out of the pages, so it does not go away with them.
		return effect(() => {
			if (entry.isClosed.value || route.path.value !== from) open.value = false
		})
	})
	return entry
}
