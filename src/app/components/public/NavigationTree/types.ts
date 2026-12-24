import type { UINavigationLink } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Un enlace de `<UINavigationTree>`.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const item: UINavigationTreeItem = { label: 'useSignal', to: '/docs/reference', code: true, featured: true }
 * ```
 */
export type UINavigationTreeItem = UINavigationLink & {
	/** Trazo SVG del icono, en una rejilla de 16 por 16; el snippet `icon` lo sustituye. */
	readonly icon?: string
	/** El texto es código: se pinta en monoespaciada y en una sola línea. */
	readonly code?: boolean
	/** Añade la etiqueta de destacado. */
	readonly featured?: boolean
	/** Otras rutas para las que este enlace también es el actual. */
	readonly aliases?: readonly string[]
}

/**
 * Un grupo de `<UINavigationTree>`.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const group: UINavigationTreeGroup = { title: 'Empezar', open: true, items: [{ label: 'Instalación', href: '/installation' }] }
 * ```
 */
export interface UINavigationTreeGroup {
	/** Título del grupo; sin él, los enlaces van sueltos y el grupo no se pliega. */
	readonly title?: string
	/** Trazo SVG del icono del grupo, en una rejilla de 16 por 16. */
	readonly icon?: string
	/** Enlaces del grupo. */
	readonly items: readonly UINavigationTreeItem[]
	/** Abierto al cargar; `true` por defecto. Un grupo con el enlace actual siempre empieza abierto. */
	readonly open?: boolean
}

/**
 * La navegación lateral de una documentación: grupos de enlaces que se pliegan, con el actual marcado. Para la
 * navegación de una aplicación, `<UISidebar>`; para los encabezados de la página, `<UITableOfContents>`.
 *
 * Cada grupo con título es un `<details>` nativo, que funciona sin JavaScript; empieza abierto salvo con `open: false`,
 * y el que contiene la página actual, siempre. Con `bind:collapsible="false"` o sin título no se pliega.
 *
 * **Accesibilidad.** Es un `<nav>` llamado `label` con una lista por grupo, y el enlace actual lleva
 * `aria-current="page"`. El mensaje sin grupos es un `role="status"`.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UINavigationTree bind:groups="groups" bind:current="route.path.value" label="Documentación" />
 * ```
 */
export type UINavigationTreeProps = UIPartProps<
	'base' | 'group' | 'title' | 'titleText' | 'chevron' | 'list' | 'link' | 'label' | 'empty',
	{
		/** Los grupos, en orden: cada uno con sus `items` y, si quieres, `title`, `icon` y `open`. */
		readonly groups: readonly UINavigationTreeGroup[]
		/** Ruta actual, para marcar el enlace con `aria-current="page"`. */
		readonly current?: string
		/** Nombre accesible de la navegación (`aria-label`); por defecto, el de los mensajes de UI. */
		readonly label?: string
		/** Los grupos se pliegan; `true` por defecto. */
		readonly collapsible?: boolean
		/** Texto de la etiqueta de un enlace con `featured`; por defecto, el de los mensajes de UI. */
		readonly featuredLabel?: string
		/** Mensaje sin grupos; el snippet `empty` lo sustituye. */
		readonly emptyText?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
