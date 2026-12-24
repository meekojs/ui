import type { ElementAttributes } from '@meekojs/meeko'

import type { UILinkTarget } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Una conversación de `<UIConversations>`. Con `href`, o con `to` para una ruta de la aplicación, la fila es un enlace; sin
 * destino, un botón que la elige.
 *
 * @since 2.0.0
 * @example
 * ```ts
 * const conversation: UIConversation = {
 * 	value: 'ana',
 * 	label: 'Ana Pérez',
 * 	preview: '¿Nos vemos a las cinco?',
 * 	time: '2026-12-12T14:03:00Z',
 * 	unread: 2,
 * }
 * ```
 */
export type UIConversation = {
	/** Identificador, el valor del modelo cuando se elige. */
	readonly value: string
	/** Nombre de la persona o del grupo; da las iniciales si no hay `image`. */
	readonly label: string
	/** URL de su foto. */
	readonly image?: string
	/** El último mensaje, en una línea. */
	readonly preview?: string
	/**
	 * Cuándo llegó, en ISO 8601 o como `Date`. Se escribe la hora si es de hoy, «ayer», el día de la semana en los últimos
	 * seis días y, antes, la fecha.
	 */
	readonly time?: string | Date
	/** Mensajes sin leer. */
	readonly unread?: number
	/** Está escribiendo: lo dice en lugar del último mensaje. */
	readonly typing?: boolean
	/** Está en línea: un punto en su foto. */
	readonly online?: boolean
	/** Fijada: lleva una marca. El orden es el de `items`. */
	readonly pinned?: boolean
	/** Silenciada: lleva una marca y su recuento no destaca. */
	readonly muted?: boolean
} & (UILinkTarget | { readonly href?: undefined; readonly to?: undefined })

/**
 * Snippets de `<UIConversations>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIConversations filterable bind:items="conversations">
 * 	<snippet name="filters"><UISegmentedControl model="only" label="Mostrar" bind:options="options" /></snippet>
 * 	<snippet name="actions" params="item"><UIMenu bind:items="actionsFor(item)" /></snippet>
 * </UIConversations>
 * ```
 */
export interface UIConversationsSnippets {
	/** Bajo el campo de búsqueda, fijo: todas, sin leer, grupos. */
	filters?: []
	/** Lo que se ve sin conversaciones, en lugar de `emptyText`. */
	empty?: []
	/**
	 * Las acciones de cada fila, como un menú con «Cambiar el nombre» y «Borrar»: recibe la conversación. Van al final de la
	 * fila, a su lado y no dentro del botón o enlace que la elige, y usarlas no elige la conversación ni emite `select`.
	 * Se ven al apuntar a la fila o con el foco dentro, y siempre en una pantalla táctil.
	 *
	 * @since 2.4.0
	 */
	actions?: [item: UIConversation]
}

/**
 * La lista de conversaciones de un chat: cada fila lleva la foto, el nombre, la hora, el último mensaje y los mensajes
 * sin leer, y es entera un enlace o un botón. Para otras listas usa `<UIItemGroup>`. En `<UILayoutChat>` va en el
 * snippet `list`.
 *
 * La elegida es el modelo (`model`), que cambian los botones; con enlaces y sin modelo, la de la ruta activa.
 * `filterable` añade un campo que busca en el nombre y el último mensaje, sin distinguir mayúsculas ni tildes, con su
 * texto en `model:filter`; con `manual` la lista no filtra. Llena la altura de su contenedor: la búsqueda queda fija y
 * la lista se desplaza. Las horas salen como fecha hasta hidratar.
 *
 * **Accesibilidad.** Es un `<ul>` con nombre, y la fila elegida lleva `aria-current` y se distingue también con colores
 * forzados. Estar en línea, silenciada, fijada y los mensajes sin leer se dicen con texto. Las acciones de una fila
 * están fuera de su enlace o botón, y se alcanzan con el teclado aunque no se vean.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIConversations
 * 	filterable
 * 	label="Conversaciones"
 * 	model="current"
 * 	bind:items="conversations"
 * 	on:select="() => (detail.value = true)"
 * />
 * ```
 */
export type UIConversationsProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'search' | 'list' | 'item' | 'row' | 'actions' | 'picture' | 'online' | 'text' | 'line' | 'name' | 'time' | 'preview' | 'marks' | 'mark' | 'empty',
		{
			/** Las conversaciones, en orden. */
			readonly items: readonly UIConversation[]
			/** `aria-label` de la lista; por defecto, `conversations.label` de los mensajes. */
			readonly label?: string
			/** Pinta un campo de búsqueda sobre la lista, ligado al modelo `filter`; `false` por defecto. */
			readonly filterable?: boolean
			/** Nombre accesible y texto de ayuda del campo de búsqueda; por defecto, `conversations.filter` de los mensajes. */
			readonly filterLabel?: string
			/** La lista no filtra: la aplicación busca con el modelo `filter` y pasa los `items`; `false` por defecto. */
			readonly manual?: boolean
			/** Hay una carga en curso: la lista se anuncia ocupada y, sin `items`, pinta unas filas de carga; `false` por defecto. */
			readonly loading?: boolean
			/** Texto sin conversaciones; por defecto, `conversations.empty` de los mensajes, o `conversations.noResults` con una búsqueda. */
			readonly emptyText?: string
			/**
			 * Quita la foto de cada fila, con el punto de quien está en línea, que sigue dicho a un lector de pantalla: en un chat con
			 * un solo asistente las iniciales no dicen nada; `false` por defecto.
			 *
			 * @since 2.4.0
			 */
			readonly hidePicture?: boolean
			/** Zona horaria IANA de las horas; por defecto, la del navegador. */
			readonly timeZone?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
