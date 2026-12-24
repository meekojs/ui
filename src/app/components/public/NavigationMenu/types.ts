import type { UILinkTarget, UINavigationLink } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Un enlace de un panel de `<UINavigationMenu>`: un título con una descripción opcional, que es toda la fila.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const entry: UINavigationMenuEntry = { label: 'Componentes', description: 'Más de sesenta, con teclado y sin JavaScript.', to: '/components' }
 * ```
 */
export type UINavigationMenuEntry = UILinkTarget & {
	/** Título de la fila: el texto del enlace. */
	readonly label: string
	/** Línea de texto bajo el título. */
	readonly description?: string
	/** Trazo SVG de un icono decorativo, en una rejilla de 16 por 16, al principio de la fila. */
	readonly icon?: string
	/** Marca (`true`) o desmarca (`false`) el enlace como página actual, por encima de la ruta activa y de la prop `current`. */
	readonly current?: boolean
}

/**
 * Un elemento de `<UINavigationMenu>` con panel: un `<button>` con `aria-expanded` y `aria-controls` que muestra una
 * rejilla de enlaces, sin destino propio.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const panel: UINavigationMenuPanel = { label: 'Producto', columns: 2, items: [{ label: 'Componentes', to: '/components' }, { label: 'Temas', to: '/themes' }] }
 * ```
 */
export interface UINavigationMenuPanel {
	/** Texto del botón. */
	readonly label: string
	/** Los enlaces del panel, en orden. */
	readonly items: readonly UINavigationMenuEntry[]
	/** Columnas del panel: `1`, `2` o `3`; `1` por defecto. En una pantalla estrecha siempre es una. */
	readonly columns?: 1 | 2 | 3
	readonly href?: never
	readonly to?: never
}

/**
 * Un elemento de la barra de `<UINavigationMenu>`: un enlace de primer nivel (`href` o `to`, con `current`) o un panel.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const items: UINavigationMenuItem[] = [{ label: 'Inicio', to: '/' }, { label: 'Guía', columns: 2, items: [{ label: 'Empezar', to: '/docs' }] }]
 * ```
 */
export type UINavigationMenuItem = (UINavigationLink & { readonly items?: never; readonly columns?: never }) | UINavigationMenuPanel

/**
 * Snippets de `<UINavigationMenu>`: `panel` sustituye la rejilla de enlaces de un panel por un contenido propio, por
 * ejemplo un destacado, y recibe el elemento.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UINavigationMenu bind:items="items">
 *   <snippet name="panel" params="item"><UICard>{item.label}</UICard></snippet>
 * </UINavigationMenu>
 * ```
 */
export interface NavigationMenuSnippets {
	/** El contenido de cada panel, en lugar de la rejilla de `items`. */
	panel?: [item: UINavigationMenuPanel]
}

/**
 * `<UINavigationMenu>` es la navegación principal de un sitio: una fila de enlaces y de botones que muestran un panel
 * de enlaces con título y descripción. Para acciones usa `<UIMenu>` o `<UIMenubar>`, y para la navegación lateral de
 * una aplicación, `<UISidebar>`.
 *
 * El panel se abre con un clic, también sin JavaScript, y con `openOnHover`, además al señalar su botón. Los enlaces de
 * primer nivel funcionan siempre. En una pantalla estrecha los paneles pasan a una columna y la fila, a
 * varias; si son muchos enlaces, ocúltala con una clase tuya y ofrécelos en un `<UIDrawer>`.
 *
 * El ancho de cada columna de un panel es `--ui-navigation-menu-column-width`.
 *
 * **Accesibilidad.** Es el patrón «disclosure navigation» del APG, no un `role="menu"`: un `<nav>` con botones
 * `aria-expanded`, y `aria-current="page"` en el enlace de la página actual. `Tab` recorre la fila y, con un panel
 * abierto, sus enlaces; `Intro` y `Espacio` lo abren y lo cierran dejando el foco en el botón, y `↓` lo abre y va al
 * primer enlace. `Esc` lo cierra y devuelve el foco al botón; un clic fuera, elegir un enlace o salir del elemento con
 * el foco también lo cierran.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UINavigationMenu
 *   openOnHover
 *   bind:items="[
 *     { label: 'Inicio', to: '/' },
 *     { label: 'Producto', columns: 2, items: [{ label: 'Componentes', description: 'Con teclado y sin JavaScript.', to: '/components' }] },
 *   ]"
 * />
 * ```
 */
export type UINavigationMenuProps = UIPartProps<
	'base' | 'list' | 'item' | 'link' | 'trigger' | 'chevron' | 'panel' | 'grid' | 'entry' | 'icon' | 'title' | 'description',
	{
		/** Los elementos de la barra: enlaces y paneles, en orden. */
		readonly items: readonly UINavigationMenuItem[]
		/** `aria-label` de la navegación; por defecto el texto `navigationMenu.label` de los mensajes («Navegación principal»). */
		readonly label?: string
		/** Ruta actual, para marcar con `aria-current="page"` los enlaces con `href` que coinciden con ella. Los de `to` siguen a la ruta activa. */
		readonly current?: string
		/** Abre el panel al señalar su botón con el ratón, tras `openDelay`, y lo cierra al salir, tras `closeDelay`, si no se pulsó. */
		readonly openOnHover?: boolean
		/**
		 * Milisegundos que espera `openOnHover` antes de abrir; `150` por defecto.
		 *
		 * @since 1.18.0 sustituye a `delay`, retirada en la 2.0.
		 * @example `<UINavigationMenu openOnHover bind:openDelay="100" bind:items="items" />`
		 */
		readonly openDelay?: number
		/** Milisegundos que espera `openOnHover` antes de cerrar, para cruzar el hueco hasta el panel; `200` por defecto. */
		readonly closeDelay?: number
		/** Clases adicionales del `<nav>`; equivale a `ui.base`. */
		readonly class?: string
	}
>
