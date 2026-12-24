import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../../Container/types'
import type { UISidebarItem, UISidebarProps } from '../../Sidebar/types'

/**
 * Qué se desplaza en un `<UILayoutDashboard>`: `page` (por defecto) es el documento, con las dos barras fijas, y `main`
 * es sólo la zona del contenido, con el armazón del alto exacto de la ventana.
 *
 * @since 1.16.0
 * @example
 * ```ts
 * const scroll: UILayoutDashboardScroll = 'main'
 * ```
 */
export type UILayoutDashboardScroll = 'page' | 'main'

/**
 * Snippets de `<UILayoutDashboard>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UILayoutDashboard bind:sidebar="{ groups }">
 * 	<snippet name="icon" params="item"><UIIcon bind:name="iconName(item)" /></snippet>
 * 	<MeekoOutlet />
 * </UILayoutDashboard>
 * ```
 */
export interface UILayoutDashboardSnippets {
	/** Una barra lateral propia, en lugar de la de la prop `sidebar`. */
	sidebar?: []
	/** El contenido de la barra superior. */
	header?: []
	/** Una segunda fila de la barra superior. */
	subheader?: []
	/** El icono de cada ítem de la prop `sidebar`, en lugar del trazo SVG: el snippet `icon` de `<UISidebar>`. */
	icon?: [item: UISidebarItem]
	/** El contenido: la `<UIPage>` de cada página. */
	default: []
}

/**
 * El armazón de un panel de administración: la barra lateral a toda la altura, la barra superior y el contenido. Para
 * una web pública, `<UILayoutDefault>`.
 *
 * Con la prop `sidebar` pinta la `<UISidebar>` y enlaza su botón del menú (modelo `collapsed` para plegarla); el
 * snippet `sidebar` pone una propia, y con `sidebarId` la barra superior pinta el botón que la abre en pantallas
 * estrechas. El contenido es la `<UIPage>` de cada página.
 *
 * Con `scroll="page"` se desplaza el documento y la barra superior queda fija. Con `"main"` el armazón mide la ventana
 * y sólo se desplaza el contenido, para tablas o chats; el router restaura igual su posición.
 *
 * `width` y `gutter` son los de `<UIContainer>` (por defecto, todo el ancho). `flush` quita los márgenes para paneles a
 * sangre, con `<UIPage fill>`. Los demás atributos, como `lang` y `dir`, llegan a la raíz.
 *
 * **Accesibilidad.** La barra superior es un `<header>`, hay un enlace para saltar al contenido y el único `<main>` lo
 * pinta `<UIPage>`.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UILayoutDashboard bind:sidebar="{ groups, user, persist: true }">
 * 	<snippet name="header"><strong>Panel</strong></snippet>
 * 	<MeekoOutlet />
 * </UILayoutDashboard>
 * ```
 */
export type UILayoutDashboardProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'column' | 'header' | 'subheader' | 'menu' | 'main' | 'content',
		{
			/**
			 * La barra lateral, con las props de `<UISidebar>`: `groups`, `brand`, `accounts`, `user`, `collapsible`, `persist`…
			 * Su botón para pantallas estrechas va en la barra superior, sin `sidebarId`. El snippet `sidebar` la sustituye.
			 *
			 * @since 2.0.0
			 * @example `<UILayoutDashboard bind:sidebar="{ groups, accounts, user }">…</UILayoutDashboard>`
			 */
			readonly sidebar?: Omit<UISidebarProps, 'bar'>
			/** Qué se desplaza: `"page"` (por defecto) o `"main"` (sólo se desplaza el contenido). */
			readonly scroll?: UILayoutDashboardScroll
			/** Ancho máximo del contenido, el de `<UIContainer>`; `"full"` por defecto. */
			readonly width?: UIContainerSize
			/**
			 * Dónde queda un contenido más estrecho que la página (`width`): `"center"` (por defecto) lo centra y `"start"` lo
			 * deja al inicio de la columna, para que el título no se desplace entre páginas de distinto ancho. También en
			 * `ui.defaults.layoutDashboard` y en `layoutProps` de una página.
			 *
			 * @since 2.2.0
			 * @example `<UILayoutDashboard width="lg" align="start">…</UILayoutDashboard>`
			 */
			readonly align?: 'center' | 'start'
			/** Margen lateral del contenido y de la barra superior, el de `<UIContainer>`; `"md"` por defecto. Con `"none"`, la barra conserva el de `"md"`. */
			readonly gutter?: UIContainerGutter
			/** Sin margen lateral ni relleno vertical, y con el contenido a toda la altura disponible; `false` por defecto. */
			readonly flush?: boolean
			/** `id` de la `<UISidebar>` de la zona `sidebar`: la barra superior pinta, en una pantalla estrecha, el botón que abre su panel. */
			readonly sidebarId?: string
			/** Nombre accesible del botón de `sidebarId`; por defecto, `sidebar.open` de los mensajes. */
			readonly menuLabel?: string
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
