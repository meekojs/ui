import type { Snippet } from '@meekojs/meeko'

import type { UIParts } from '../../../types/theme'
import type { UIMessageColor, UIMessageVariant } from '../Alert/types'

/**
 * El botón de acción de un aviso, con datos en vez de un snippet: lo que una página puede pasar a `useToast().add()`.
 *
 * @example `const action: UIToastAction = { label: 'Deshacer', onClick: restore }`
 */
export interface UIToastAction {
	/** Texto del botón, que es también su nombre accesible. */
	label: string
	/**
	 * Se llama al pulsarlo, una sola vez, y el aviso se cierra en el acto, sin esperar a la promesa que devuelva. Un
	 * fallo no se captura: llega a la consola y al registro de errores de la app.
	 */
	onClick: () => void | Promise<void>
}

/**
 * Aviso breve que aparece en una esquina y se cierra solo. Lo normal es crearlo con `useToast().add()`, que pinta el
 * host de `<UIApp>`. Para un aviso que se queda junto a su contenido, `<UIAlert>`.
 *
 * Sin `variant` ni `color` es la superficie elevada (`soft` y `neutral`). Dura 5 segundos, o 10 con `action`, `actions` o
 * `color="danger"`, y su tiempo se detiene bajo el puntero, con el foco y con la pestaña oculta. También se cierra
 * deslizándolo hacia el final de la línea. No se puede llamar a `useToast().add()` en el servidor.
 *
 * **Accesibilidad.** El host de `<UIApp>` es una región `aria-live` y un aviso `danger` es un `role="alert"`; suelto,
 * el texto es un `role="status"`. No roba el foco, y si se cierra con el foco dentro, lo pasa a otro aviso o a donde
 * estaba. No pongas en un aviso que se va solo la única forma de hacer algo.
 *
 * @since 1.12.0 `variant` y `color` sustituyen a `tone`.
 * @example `<UIToast text="Cambios guardados" color="success" />`
 */
export type UIToastProps = UIParts<'base' | 'content' | 'message' | 'title' | 'description' | 'actions' | 'dismiss'> & {
	/**
	 * Mensaje de la notificación: atajo de `title`. Si llegan `text` y `title`, gana `title` y `text` se ignora.
	 * Hace falta `text` o `title`.
	 */
	text?: string
	/**
	 * Título de la notificación, en negrita cuando lleva `description`. Se anuncia junto a la descripción, en un
	 * mismo mensaje.
	 *
	 * @since 2.4.0
	 * @example `useToast().add({ title: 'Plan activado', description: 'Ya puedes invitar a tu equipo', color: 'success' })`
	 */
	title?: string
	/**
	 * Texto secundario bajo el título. Se anuncia con él, en un mismo mensaje.
	 *
	 * @since 2.4.0
	 */
	description?: string
	/**
	 * Un botón bajo el texto, como `Deshacer`: al pulsarlo llama a `onClick` y cierra el aviso, como su botón de cerrar.
	 * Si además hay `actions` (la prop o el snippet), ganan ellas y `action` no se pinta.
	 *
	 * @example `useToast().add({ text: 'Archivo borrado', action: { label: 'Deshacer', onClick: restore } })`
	 */
	action?: UIToastAction
	/**
	 * Las acciones del aviso como snippet, para `useToast().add()`; en `<UIToast>` basta el snippet `actions`, que gana
	 * a la prop.
	 */
	actions?: Snippet<[]>
	/** Tratamiento visual: `soft`, `surface`, `outline` o `solid`; `"soft"` por defecto. */
	variant?: UIMessageVariant
	/**
	 * Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`; `"neutral"` por
	 * defecto. `danger` se anuncia con `role="alert"`. El host de `UIApp` pinta la notificación, así que `auto` es el
	 * acento del contexto de la app, no el de donde se llamó a `useToast().add()`.
	 */
	color?: UIMessageColor
	/**
	 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): la notificación es
	 * un sólido de ese color, con el texto que más contraste le da. Gana a `variant` y `color`. Va en
	 * `--ui-surface-source`: la notificación se pinta como `variant="solid"` con el tono `ui-tone-custom`.
	 *
	 * @since 1.15.0
	 * @example `useToast().add({ text: 'Plan activado', surface: '#7c3aed' })`
	 */
	surface?: string
	/**
	 * Milisegundos hasta cerrar; `0` e `Infinity` conservan el aviso. Se pausa con hover, con foco y mientras la pestaña
	 * está oculta; en `UIApp`, con toda la pila. Sin `duration` son 5000, o 10000 si lleva `action`, `actions` o `color="danger"`; una `duration` explícita gana siempre.
	 *
	 * @since 1.16.0 el valor por defecto es mayor con acciones o `danger`, y el tiempo se detiene con la pestaña oculta.
	 */
	duration?: number
	/** Nombre accesible del botón de cerrar; por defecto, el de los mensajes de UI. */
	closeLabel?: string
}

/** Entrada del host de notificaciones. @example const entry: UIToastEntry = { id: 1, text: 'Guardado' } */
export interface UIToastEntry extends UIToastProps {
	/** Identidad estable asignada por el host. */
	id: number
}

/** Acciones de notificación dentro de UIApp. @example const id = useToast().add({ text: 'Guardado' }) */
export interface UIToastContext {
	/**
	 * Añade una notificación; devuelve su ID. Admite las props de `<UIToast>` (`title`, `description`, `variant`, `color`, `surface`, `duration`…); `text` es el atajo de `title`.
	 * El host de `UIApp` la pinta, así que `color: 'auto'` se resuelve con el contexto de la app y no con el de la
	 * superficie desde la que se llama; para llevar otro contexto, pasa `surface` (un color CSS) o un `color` explícito.
	 * El host muestra 5 a la vez como máximo (`toastMax` de `UIApp` lo cambia): al pasar de ahí cierra la más antigua que no sea persistente (`duration: 0`) ni tenga el puntero o el foco.
	 *
	 * @example `useToast().add({ text: 'Plan activado', surface: '#7c3aed' })`
	 */
	add(props: UIToastProps): number
	/** Cierra una notificación. */
	remove(id: number): void
	/** Cierra todas las notificaciones. */
	clear(): void
}
