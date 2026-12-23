// The look of <UIToast> and of the host of the toasts in <UIApp>: the box, the actions and the close button of
// <UIAlert> (../../theme/base/message.ts), raised and in the corner. A toast with a background is a surface, as an
// alert (painted on its root, declared on its content and its close button); the neutral one is the raised surface. It is painted in <UIApp>, so its context is the one of the app and
// not the one of the place where `useToast().add()` was called. What stays in view-transitions.css: the pseudo-elements of the View
// Transition that closes a toast, which belong to the document, and the keyframes. Dragging it sideways to dismiss it
// (utils/swipe.ts) moves it with `translate` and `--ui-swipe`, and the toast fades with the second.
import type { ThemeVariants } from '../../utils/theme'

import { messageActions, messageBox, messageCompounds, messageDismiss, messageSelection } from '../../theme/base/message'
import { scrollFadeY } from '../../theme/base/scroll-fade'
import { defineTheme } from '../../utils/theme'
import { messageSurfaces } from '../Alert/theme'

/**
 * The space from the end of the line to the toasts, `--toast-edge`: the space token, or the safe area of the device where it
 * takes more (the notch and the rounded corners of a page with `viewport-fit=cover`), which is the one of the left in RTL.
 * And where a toast comes from, `--toast-shift`: its own width and that space, off the screen.
 */
const toastEdge = [
	'[--toast-edge:max(var(--ui-space-4),env(safe-area-inset-right))] rtl:[--toast-edge:max(var(--ui-space-4),env(safe-area-inset-left))]',
	'[--toast-shift:calc(100%_+_var(--toast-edge))] rtl:[--toast-shift:calc(-100%_-_var(--toast-edge))]',
].join(' ')

/**
 * Receta de `UIToast`: los `variant` y `color` de `UIAlert`, con los slots `base`, `content`, `message` (la caja que se anuncia, con el
 * título y la descripción dentro), `title`, `description`, `actions` y `dismiss`. Sin ellas es `soft` y `neutral`: la superficie elevada, con su sombra. Con fondo es una superficie, como `UIAlert`.
 *
 * @example
 * ```ts
 * import { toastTheme } from '@meekojs/ui/theme'
 *
 * const { base, message } = toastTheme({ color: 'success' })
 * ```
 */
export const toastTheme = defineTheme({
	slots: {
		base: [
			...messageBox,
			'inset-auto m-0 [box-shadow:var(--ui-shadow-md)]',
			'transition-[opacity,translate] duration-(--ui-duration-slow) ease-out',
			'motion-reduce:transition-none motion-reduce:duration-0',
			// The finger drags it sideways: the browser keeps the vertical scroll and the zoom. It fades as it goes.
			'[touch-action:pan-y_pinch-zoom] [opacity:calc(1-var(--ui-swipe,0))]',
			// A manual popover: closed, it is not painted, whatever `display` the box has.
			'[&[popover]:not(:popover-open)]:hidden',
			// Its exit is a View Transition (view-transitions.css) with a name only during its own type, by the side it leaves
			// through: the end of the line, which is the right, or the left in RTL.
			'[html:active-view-transition-type(ui-toast-close)_&[data-meeko-ui-toast-state=closing]]:[view-transition-name:ui-toast-right]',
			'[html:active-view-transition-type(ui-toast-close)_&[data-meeko-ui-toast-state=closing]:dir(rtl)]:[view-transition-name:ui-toast-left]',
		],
		content: 'min-w-0 flex-1',
		message: 'min-w-0',
		// Bold only when a description follows it: a toast with just its message looks as it always did.
		title: 'm-0 text-inherit [&:has(+p)]:font-semibold',
		description: 'm-0 text-inherit',
		actions: messageActions,
		dismiss: messageDismiss,
	},
	variants: messageSelection.variants,
	compoundVariants: [...messageSurfaces(['content', 'dismiss']), ...messageCompounds('ui-surface-raised border-ui-border bg-ui-surface text-ui-foreground')],
	defaultVariants: { variant: 'soft', color: 'neutral' },
})

/** Variantes de la receta de `UIToast`, derivadas de `toastTheme`. */
export type ToastThemeProps = ThemeVariants<typeof toastTheme>

/** Set on the toasts in view when their host moves (utils/toast-host.ts): shown again, they do not enter again. */
export const toastSettled = 'data-meeko-ui-toast-settled'

/**
 * Where a toast is: in the host of <UIApp>, which places it, or alone, as a popover in the corner. Not a
 * variant, so that it is no prop of the public type: only the host decides it. Both slide in from the end of the line,
 * in the host as soon as it is added, alone as it opens.
 */
export const toastPlacement = {
	hosted: 'pointer-events-auto static w-full [&:not([data-meeko-ui-toast-settled])]:starting:[translate:var(--toast-shift)_0]',
	alone: `${toastEdge} fixed end-(--toast-edge) bottom-[max(var(--ui-space-4),env(safe-area-inset-bottom))] w-[min(var(--ui-toast-width),calc(100%-var(--ui-space-8)))] open:starting:[translate:var(--toast-shift)_0]`,
}

/**
 * The host of the toasts in <UIApp>: a manual popover in the corner that stacks them and scrolls. It reaches the edges of
 * the screen and its padding is the space around the toasts, so that it cuts off neither their shadow nor a toast that
 * enters or is dragged out. It takes no pointer: what is under that space, or between two toasts, answers to it.
 */
export const toastHost = [
	toastEdge,
	'pointer-events-none fixed inset-auto end-0 bottom-0 m-0 box-border grid gap-2',
	'ps-4 pe-(--toast-edge) pt-[max(var(--ui-space-4),env(safe-area-inset-top))] pb-[max(var(--ui-space-4),env(safe-area-inset-bottom))]',
	'max-h-full w-full max-w-[calc(var(--ui-toast-width)+var(--ui-space-4)+var(--toast-edge))] overflow-x-hidden overflow-y-auto',
	// No scrollbar: it would push the toasts inward, and it takes no pointer. The edge fades where there are more.
	`[scrollbar-width:none] ${scrollFadeY}`,
	'[border:0] bg-transparent',
	'[&:not(:popover-open)]:hidden',
].join(' ')
