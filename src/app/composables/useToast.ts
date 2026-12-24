import type { PluginApp } from '@meekojs/meeko/framework'

import { createContext, inject, onCleanup, signal } from '@meekojs/meeko'

import type { UIToastContext, UIToastEntry, UIToastProps } from '../components/public/Toast/types'

import { createToastStack, toastDuration } from '../utils/toast-timer'

const toastKey = createContext<UIToastContext>('@meekojs/ui/toast')

/** How many toasts the host shows at once: past it, the oldest one that is not persistent (`duration: 0`) is dismissed. */
export const toastMax = 5

/**
 * The limit that a `toastMax` asks for: `0` and `Infinity` are no limit, a negative number or `NaN` is the default, and a
 * fraction rounds down, to 1 at least. Nothing (`undefined`) is the default too.
 */
export function resolveToastMax(value: number | undefined): number {
	if (value === undefined || Number.isNaN(value) || value < 0) return toastMax
	if (value === 0 || value === Infinity) return Infinity
	return Math.max(1, Math.floor(value))
}

/**
 * The entries without the oldest dismissible ones that exceed `max`. The last, the newest, always stays, and one that is
 * being read or used (`inUse`) goes only if there is no other.
 */
function capEntries(entries: readonly UIToastEntry[], max: number, inUse: (id: number) => boolean): readonly UIToastEntry[] {
	const kept = [...entries]
	while (kept.length > max) {
		const dismissible = kept.slice(0, -1).filter((entry) => toastDuration(entry) > 0)
		const oldest = dismissible.find((entry) => !inUse(entry.id)) ?? dismissible[0]
		if (!oldest) break
		kept.splice(kept.indexOf(oldest), 1)
	}
	return kept
}

/**
 * Notificaciones de la aplicación con un host UIApp. El estado se aísla por petición SSR.
 * @since 1.8.0
 * @example
 * ```ts
 * import { useToast } from '@meekojs/ui/runtime'
 * const toast = useToast()
 * toast.add({ text: 'Cambios guardados', color: 'success', duration: 5000 })
 * ```
 */
export function useToast(): UIToastContext {
	const context = inject(toastKey)
	if (!context) throw new Error('useToast requires a parent UIApp')
	return context
}

/** Estado privado del host; no se comparte entre peticiones ni aplicaciones. */
export function createToastManager(initial: number = toastMax) {
	let max = initial
	const entries = signal<readonly UIToastEntry[]>([])
	const stack = createToastStack()
	const inUse = (id: number): boolean => stack.timers.get(id)?.held === true
	let nextId = 0
	const context: UIToastContext = {
		add(props: UIToastProps) {
			const id = ++nextId
			entries.value = capEntries([...entries.value, { ...props, id }], max, inUse)
			return id
		},
		remove(id) {
			entries.value = entries.value.filter((entry) => entry.id !== id)
		},
		clear() {
			entries.value = []
		},
	}
	return {
		...context,
		entries,
		stack,
		/** Changes the limit (`<UIApp toastMax>`); the toasts in view that exceed a lower one are dismissed at once. */
		setMax(value: number | undefined) {
			max = resolveToastMax(value)
			const kept = capEntries(entries.value, max, inUse)
			if (kept.length !== entries.value.length) entries.value = kept
		},
	}
}

const managerKey = createContext<ReturnType<typeof createToastManager>>('@meekojs/ui/toast.manager')

/** Registro privado por aplicación, antes de hidratar páginas y layouts. */
export function installToastPlugin(app: Pick<PluginApp, 'provide' | 'side'>): void {
	const manager = createToastManager()
	app.provide(managerKey, manager)
	app.provide(toastKey, {
		...manager,
		add(props) {
			if (app.side !== 'client') throw new Error('Toasts can only be opened in the browser')
			return manager.add(props)
		},
	})
}

/** Vincula el host visual a la vida de UIApp. */
export function useToastHost() {
	const manager = inject(managerKey)
	onCleanup(manager.clear)
	return manager
}
