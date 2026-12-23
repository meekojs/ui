import type { ElementAttributes } from '@meekojs/meeko'

import type { UIBrand, UINavigationLink } from '../../types/navigation'
import type { UIPartProps } from '../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../Container/types'
import type { UIDrawerSide } from '../Drawer/types'

/**
 * Un enlace de `<UIHeader>`: el de la barra y el del menú de las pantallas estrechas, con un icono opcional
 * ante el texto.
 *
 * @since 1.18.0
 * @example
 * ```ts
 * const item: UIHeaderItem = { label: 'Blog', to: '/blog', icon: 'M3 3h10v10H3z' }
 * ```
 */
export type UIHeaderItem = UINavigationLink & {
	/**
	 * Trazo SVG del icono, en una rejilla de 16 por 16, ante el texto en la barra y en el menú. El snippet `icon`
	 * lo sustituye: con él, `icon` puede ser cualquier texto que el snippet entienda, como el nombre de un icono.
	 *
	 * @since 1.16.0
	 */
	readonly icon?: string
}

/**
 * Cómo se abre el menú de las pantallas estrechas de un `<UIHeader>`: `dropdown` es un desplegable nativo (`popover`)
 * bajo la barra, que no retiene el foco; `drawer` es un panel modal (`<UIDrawer>`) que lo retiene, con título y botón
 * de cerrar.
 *
 * @since 1.18.0
 * @example
 * ```ts
 * const menuMode: UIHeaderMenuMode = 'drawer'
 * ```
 */
export type UIHeaderMenuMode = 'dropdown' | 'drawer'

/**
 * La cabecera de una web: una barra de alto fijo (`--ui-header-height`) con la marca, los enlaces y las acciones. Para
 * la navegación de una aplicación, `<UISidebar>`.
 *
 * Por debajo de 48rem los enlaces pasan a un menú que se abre sin JavaScript: un desplegable o, con
 * `menuMode="drawer"`, un panel modal. Las acciones siguen en la barra. Si los enlaces no caben, se desplazan en
 * horizontal.
 *
 * Los demás atributos (`id`, `data-*`, `aria-*`) llegan al `<header>`: `data-theme="dark"` hace de la barra y de su
 * menú una isla del tema oscuro.
 *
 * **Accesibilidad.** Es un `<header>` con un `<nav>` llamado `label`, y el enlace actual lleva `aria-current="page"`.
 * El botón del menú se llama `menuLabel`. El desplegable se cierra con `Esc` y al pulsar fuera, sin retener el foco; el
 * panel lo retiene.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIHeader bind:brand="brand" bind:items="items" bind:current="route.path.value">
 * 	<snippet name="actions"><UIThemeToggle /></snippet>
 * </UIHeader>
 * ```
 */
export type UIHeaderProps = Omit<ElementAttributes<'header'>, 'class'> &
	UIPartProps<
		'base' | 'bar' | 'nav' | 'link' | 'actions' | 'toggle' | 'menu' | 'menuNav' | 'menuHeading' | 'menuTitle' | 'menuClose' | 'menuBody',
		{
			/**
			 * La marca, al inicio de la barra: un enlace con su logotipo y su nombre. El snippet `brand` la sustituye.
			 */
			readonly brand?: UIBrand
			/**
			 * Los enlaces de la barra y del menú estrecho, en orden; el snippet `nav` los sustituye sólo en la barra.
			 */
			readonly items?: readonly UIHeaderItem[]
			/** Ruta actual, para marcar el enlace con `aria-current="page"`. */
			readonly current?: string
			/** Nombre accesible de la navegación (`aria-label`); por defecto, el de los mensajes de UI. */
			readonly label?: string
			/**
			 * Nombre accesible del botón del menú y de su navegación y, con `menuMode="drawer"`, título del panel; por
			 * defecto, el de los mensajes de UI.
			 */
			readonly menuLabel?: string
			/**
			 * Cómo se abre el menú de las pantallas estrechas: `"dropdown"` (por defecto) es un desplegable bajo la barra,
			 * que no retiene el foco ni lleva botón de cerrar; `"drawer"` lo abre en un `<UIDrawer>` modal que retiene el foco,
			 * con título (`menuLabel`), botón de cerrar (texto `header.close` de `ui.messages`) y cierre con Escape o al
			 * pulsar fuera; `menuSide` elige el lado. En un panel, las clases de `ui.menu` van al `<dialog>`, `ui.menuHeading`, `ui.menuTitle`,
			 * `ui.menuClose` y `ui.menuBody`, a sus partes, y `ui.menuNav` y
			 * `ui.link` se aplican como en el desplegable. Admite `ui.defaults.header.menuMode`.
			 *
			 * @since 1.18.0
			 * @example `<UIHeader menuMode="drawer" bind:items="items" />`
			 */
			readonly menuMode?: UIHeaderMenuMode
			/**
			 * Lado por el que entra el panel con `menuMode="drawer"`: `"end"` (por defecto, el del botón del menú) o
			 * `"start"`, como `side` de `<UISidebar>`.
			 *
			 * @since 1.18.0
			 * @example `<UIHeader menuMode="drawer" menuSide="end" bind:items="items" />`
			 */
			readonly menuSide?: UIDrawerSide
			/** Se queda fija arriba al desplazarse; `true` por defecto. */
			readonly sticky?: boolean
			/** Ancho máximo del contenido, como en `<UIContainer>`; `"2xl"` por defecto, el de `<UILayoutDocs>`. */
			readonly width?: UIContainerSize
			/**
			 * Nombre anterior de `width`; `width` gana.
			 *
			 * @deprecated Usa `width`; `size` desaparece en la 3.0.
			 */
			readonly size?: UIContainerSize
			/**
			 * Margen lateral del contenido, como en `<UIContainer>`; `"md"` por defecto. `"none"` deja el margen a
			 * las clases de `ui.bar`.
			 *
			 * @since 1.18.0
			 * @example `<UIHeader width="full" gutter="sm" bind:items="items" />`
			 */
			readonly gutter?: UIContainerGutter
			/**
			 * Superficie de un color cualquiera (un color CSS: `#0f172a`, `oklch(…)`, `var(--marca)`): la barra y el menú
			 * pasan a ser un sólido de ese color, con el texto que más contraste le da, y sus enlaces, botones y campos
			 * toman colores derivados de él. Sin ella la barra pinta la superficie de su contexto (la de la página) y el
			 * menú es una superficie elevada. Va en `--ui-surface-source`, con la clase `ui-surface`.
			 *
			 * @since 1.15.0
			 * @example `<UIHeader surface="#0f172a" bind:items="items" />`
			 */
			readonly surface?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
