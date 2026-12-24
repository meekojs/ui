import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/** Dónde empieza un `UIMessageScroller`: en el último mensaje (`end`) o en el primero (`start`). */
export type UIMessageScrollerPosition = 'end' | 'start'

/**
 * Snippets de `<UIMessageScroller>`: `item` pinta cada elemento de `items`, y `default` es el contenido de un
 * desplazador sin `items`, donde cada hijo directo es un mensaje.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIMessageScroller bind:items="messages" label="Chat">
 * 	<snippet name="item" params="message"><p>{message.text}</p></snippet>
 * </UIMessageScroller>
 * ```
 */
export interface MessageScrollerSnippets<Item = unknown> {
	/** Un mensaje por elemento de `items`; recibe el elemento y su posición. */
	item?: [item: Item, index: number]
	/** Los mensajes escritos a mano, un hijo directo por mensaje; cada uno lleva `data-message-id` para poder saltar a él. */
	default?: []
	/**
	 * Lo que se ve cuando `items` está vacío (y no se está cargando): un texto o unas sugerencias, centrados en la caja. Va
	 * fuera del `role="log"`, así que un lector de pantalla no lo anuncia como un mensaje.
	 *
	 * @since 1.16.0
	 */
	empty?: []
}

/**
 * Opciones de `scrollToMessage`.
 *
 * @since 1.15.0
 * @example `scroller.value?.scrollToMessage('m-12', { highlight: false })`
 */
export interface MessageScrollerJumpOptions {
	/** Resalta el mensaje un momento al llegar a él; `true` por defecto. */
	readonly highlight?: boolean
	/** `smooth` o `auto`; por defecto, `smooth` salvo con `prefers-reduced-motion: reduce`. */
	readonly behavior?: 'auto' | 'smooth'
}

/**
 * Lo que `<UIMessageScroller>` expone a su padre por una `ref:`.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const scroller = useElementRef('scroller')
 * const jump = () => scroller.value?.scrollToMessage('m-12')
 * ```
 */
export interface MessageScrollerExposed {
	/**
	 * Lleva el mensaje con ese `id` (el valor de `by` de su elemento, o el `data-message-id` de un hijo) al centro de la
	 * vista, lo resalta un momento y le pasa el foco. Devuelve `false` si ese mensaje no está en el documento.
	 */
	scrollToMessage(id: string, options?: MessageScrollerJumpOptions): boolean
	/** Va al último mensaje y vuelve a pegar el desplazador al final. */
	scrollToEnd(behavior?: 'auto' | 'smooth'): void
	/** Va al primer mensaje cargado. */
	scrollToStart(behavior?: 'auto' | 'smooth'): void
}

/**
 * La caja que desplaza una conversación y la mantiene en el último mensaje. Para otro contenido que se desplaza usa
 * `<UIScrollArea>`, y para cargar más al llegar al final de una lista, `<UIInfiniteScroll>`.
 *
 * Los mensajes son los `items` con el snippet `item` o, sin ellos, los hijos del snippet por defecto. Con
 * `position="end"` la página sale ya en el último mensaje, sin JavaScript, y lo que se añade arriba no mueve lo que se
 * lee. Con JavaScript, quien está al final sigue lo que llega; quien ha subido no se mueve y ve un botón para volver,
 * con el número de mensajes nuevos. Al llegar arriba emite `top` para cargar historial. Por una `ref:` expone
 * `scrollToMessage(id)`, `scrollToEnd()` y `scrollToStart()`.
 *
 * **Accesibilidad.** Es un `role="log"` con nombre, que anuncia los mensajes nuevos, y el teclado llega con Tab y lo
 * desplaza. Mientras `loading` inserta historial, el anuncio se silencia. Con movimiento reducido los saltos son
 * inmediatos.
 *
 * Se ajusta con `--ui-message-scroller-gap`, `--ui-message-scroller-padding` y `--ui-message-scroller-padding-inline`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIMessageScroller maxHeight="lg" label="Conversación" bind:items="messages" model:atEnd="atEnd" on:top="loadOlder">
 * 	<snippet name="item" params="message"><p>{message.text}</p></snippet>
 * </UIMessageScroller>
 * ```
 */
export type UIMessageScrollerProps<Item = unknown> = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'scroller' | 'list' | 'sentinel' | 'controls' | 'button' | 'count' | 'loading' | 'empty' | 'indicator',
		{
			/** Los mensajes, que pinta el snippet `item`. Sin ellos, los hijos del snippet por defecto son los mensajes. */
			items?: readonly Item[]
			/** Qué hace de clave de cada elemento: el nombre de una propiedad (`"id"` por defecto) o una función que la devuelve. */
			by?: string | ((item: Item, index: number) => string | number)
			/**
			 * Dónde empieza: `end` (por defecto), en el último mensaje, con una caja `column-reverse` que lo logra sin
			 * JavaScript; o `start`, en el primero.
			 */
			position?: UIMessageScrollerPosition
			/**
			 * Alto máximo de la escala de `UIScrollArea`: `sm`, `md`, `lg`, `xl` o `none`, que ocupa todo el alto de su
			 * contenedor (éste necesita tenerlo) o el de una clase; `"none"` por defecto.
			 */
			maxHeight?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
			/** Nombre accesible del registro (`aria-label`); por defecto, el mensaje `messageScroller.label`. */
			label?: string
			/** `aria-labelledby` del registro, si un título visible ya lo nombra; sustituye a `label`. */
			labelledBy?: string
			/** Hay un historial que cargar: se está pidiendo. Pausa el evento `top`, muestra un indicador y silencia el anuncio de lo que se inserta. */
			loading?: boolean
			/**
			 * Una respuesta se está escribiendo: pone `aria-busy` en el registro mientras dura, para que el lector de pantalla
			 * anuncie el texto final una vez en vez del primer fragmento. A diferencia de `loading`, no pausa `top` ni muestra
			 * el indicador.
			 *
			 * @since 1.16.0
			 */
			busy?: boolean
			/** `false` si ya no hay mensajes más antiguos: deja de emitir `top`; `true` por defecto. */
			hasMore?: boolean
			/** Cuenta los mensajes que llegan mientras el lector está arriba y la muestra en el botón «Ir al final»; `true` por defecto. */
			counter?: boolean
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
