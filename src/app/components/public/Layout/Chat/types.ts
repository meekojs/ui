import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../../Container/types'
import type { UISidebarItem, UISidebarProps } from '../../Sidebar/types'

/**
 * Snippets de `<UILayoutChat>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UILayoutChat bind:sidebar="{ groups, user }">
 * 	<snippet name="listHeader"><strong>Chats</strong></snippet>
 * 	<snippet name="list"><UIConversations filterable bind:items="conversations" /></snippet>
 * 	<MeekoOutlet />
 * </UILayoutChat>
 * ```
 */
export interface UILayoutChatSnippets {
	/** Una barra lateral propia, en lugar de la de la prop `sidebar`. */
	sidebar?: []
	/** El icono de cada ítem de la prop `sidebar`, en lugar del trazo SVG: el snippet `icon` de `<UISidebar>`. */
	icon?: [item: UISidebarItem]
	/** El contenido de la barra de la lista: su título y sus acciones. */
	listHeader?: []
	/** La lista de conversaciones, normalmente un `<UIConversations>`. */
	list?: []
	/** El contenido de la barra superior de la conversación: con quién es y sus acciones. */
	header?: []
	/** La zona de mensajes: un `<UIMessageScroller>` o un estado vacío, dentro de la `<UIPage fill>` de la página. */
	default: []
	/** La caja de envío, normalmente un `<UIComposer>`. */
	composer?: []
}

/**
 * El armazón de una pantalla de conversación, como la de una aplicación de mensajería: la barra lateral, la lista de
 * conversaciones y la conversación. Para una lista y un detalle dentro de una página, `<UISplitView>`.
 *
 * Mide exactamente la ventana (o su padre, con `embedded`) y no se desplaza: se desplazan la lista
 * (`<UIConversations>`) y los mensajes (`<UIMessageScroller>`). La barra lateral sale de la prop `sidebar`, con las
 * props de `<UISidebar>`, o del snippet `sidebar`.
 *
 * Desde 64rem la lista y la conversación están juntas; por debajo se ve una, la del modelo `detail`: ponlo en `true` al
 * elegir una conversación. Con `selected` en `false` no hay `header` ni `composer`, y la zona de mensajes queda para un
 * `<UIEmpty>`.
 *
 * La lista mide `--ui-layout-chat-list-width` (20rem). `width` y `gutter`, los de `<UIContainer>`, dan el ancho de
 * lectura de los mensajes y de la caja de envío.
 *
 * **Accesibilidad.** Sin `embedded`, la zona de mensajes lleva una `<UIPage fill>`, que pinta el `<main>`, y hay un
 * enlace para saltar a ella; con `embedded` es una `<section>` llamada `label`. Al pasar de la lista a la conversación
 * y al volver, el foco sigue a lo que aparece.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UILayoutChat model:detail="open" bind:sidebar="{ groups, accounts, user }" bind:selected="Boolean(current.value)">
 * 	<snippet name="listHeader"><strong>Chats</strong></snippet>
 * 	<snippet name="list">
 * 		<UIConversations filterable model="current" bind:items="conversations" on:select="() => (open.value = true)" />
 * 	</snippet>
 * 	<snippet name="header"><strong>Ana Pérez</strong></snippet>
 * 	<UIPage fill>
 * 		<UIMessageScroller bind:items="messages" bind:label="'Mensajes'">
 * 			<snippet name="item" params="message">…</snippet>
 * 		</UIMessageScroller>
 * 	</UIPage>
 * 	<snippet name="composer"><UIComposer model="draft" on:submit="send" /></snippet>
 * </UILayoutChat>
 * ```
 */
export type UILayoutChatProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'list' | 'listHeader' | 'column' | 'header' | 'menu' | 'back' | 'main' | 'composer',
		{
			/**
			 * La barra lateral, con las props de `<UISidebar>`: `groups`, `brand`, `accounts`, `user`, `collapsible`, `persist`…
			 * Su botón para pantallas estrechas va en la barra superior, sin `sidebarId`. El snippet `sidebar` la sustituye.
			 *
			 * @since 2.0.0
			 * @example `<UILayoutChat bind:sidebar="{ groups, accounts, user }">…</UILayoutChat>`
			 */
			readonly sidebar?: Omit<UISidebarProps, 'bar'>
			/**
			 * Hay una conversación elegida; con `false` no se pintan `header` ni `composer`, y la zona de mensajes queda para un
			 * estado vacío. `true` por defecto.
			 *
			 * @since 2.0.0
			 */
			readonly selected?: boolean
			/**
			 * Nombre accesible de la zona `list`; por defecto, `conversations.label` de los mensajes.
			 *
			 * @since 2.0.0
			 */
			readonly listLabel?: string
			/**
			 * Nombre accesible del botón que vuelve a la lista; por defecto, `splitView.back` de los mensajes.
			 *
			 * @since 2.0.0
			 */
			readonly backLabel?: string
			/**
			 * Llena la altura de su padre en vez de la de la ventana, con la zona de mensajes como `<section>` y sin
			 * enlace para saltar; `false` por defecto.
			 */
			readonly embedded?: boolean
			/** Ancho de lectura de los mensajes y de la caja de envío, el de `<UIContainer>`; `"md"` por defecto. */
			readonly width?: UIContainerSize
			/** Margen lateral mínimo de los mensajes y de la caja de envío, el de `<UIContainer>`; `"md"` por defecto. */
			readonly gutter?: UIContainerGutter
			/** `id` de la `<UISidebar>` de la zona `sidebar`: la barra superior pinta, en una pantalla estrecha, el botón que abre su panel. */
			readonly sidebarId?: string
			/** Nombre accesible del botón de `sidebarId`; por defecto, `sidebar.open` de los mensajes. */
			readonly menuLabel?: string
			/** Nombre accesible de la zona de mensajes con `embedded` (la `<section>`); sin ella no tiene nombre. */
			readonly label?: string
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. Sin efecto con `embedded`. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
