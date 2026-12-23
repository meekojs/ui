import type { ElementAttributes } from '@meekojs/meeko'

import type { UIBrand, UINavigationLink } from '../../types/navigation'
import type { UIPartProps } from '../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../Container/types'

/**
 * Un enlace de `<UIFooter>`, de una columna o de la fila legal, con un icono opcional tras el texto.
 *
 * @since 1.16.0
 * @example
 * ```ts
 * const item: UIFooterItem = { label: 'Contacto', to: '/contacto', icon: 'M5 11 11 5M6 5h5v5', strong: true }
 * ```
 */
export type UIFooterItem = UINavigationLink & {
	/**
	 * Trazo SVG del icono, en una rejilla de 16 por 16, tras el texto y del tamaño del texto. El snippet `icon` lo
	 * sustituye: con él, `icon` puede ser cualquier texto que el snippet entienda, como el nombre de un icono.
	 *
	 * @since 1.16.0
	 */
	readonly icon?: string
	/**
	 * Destaca el enlace con el peso medio, el del título de su columna: para la acción principal del pie.
	 *
	 * @since 1.16.0
	 */
	readonly strong?: boolean
}

/**
 * Una columna de enlaces de `<UIFooter>`.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const group: UIFooterGroup = { title: 'Recursos', items: [{ label: 'Guía', to: '/docs' }] }
 * ```
 */
export interface UIFooterGroup {
	/** Título de la columna. */
	readonly title: string
	/**
	 * Texto entre el título y los enlaces.
	 *
	 * @since 1.16.0
	 * @example `{ title: 'Conversemos', description: 'Cuéntanos tu proyecto.', items: [{ label: 'Contacto', to: '/contacto' }] }`
	 */
	readonly description?: string
	/** Enlaces de la columna. */
	readonly items: readonly UIFooterItem[]
}

/**
 * El pie de una web: la marca y su descripción, columnas de enlaces (`groups`) y una fila final con la línea legal y
 * más enlaces (`items`).
 *
 * Cada parte se pinta sólo si le das contenido. Por debajo de 48rem las dos zonas se apilan. Los demás atributos (`id`,
 * `data-*`, `aria-*`) llegan al `<footer>`.
 *
 * **Accesibilidad.** Las columnas son un `<nav>` llamado `label` y la fila de `items`, otro llamado `legalLabel`: dos
 * navegaciones necesitan nombres distintos.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIFooter bind:brand="brand" description="Un framework con SSR." bind:groups="groups">
 * 	<snippet name="legal">MIT</snippet>
 * </UIFooter>
 * ```
 */
export type UIFooterProps = Omit<ElementAttributes<'footer'>, 'class'> &
	UIPartProps<
		'base' | 'inner' | 'about' | 'actions' | 'groups' | 'title' | 'groupDescription' | 'list' | 'link' | 'icon' | 'legal' | 'legalText' | 'legalNav',
		{
			/**
			 * La marca, sobre la descripción: un enlace con su logotipo y su nombre. El snippet `brand` la sustituye.
			 */
			readonly brand?: UIBrand
			/** Texto bajo la marca; el snippet `about` lo sustituye. */
			readonly description?: string
			/** Las columnas de enlaces, cada una con su `title`, sus `items` y, si quieres, una `description`. */
			readonly groups?: readonly UIFooterGroup[]
			/** Los enlaces de la fila final, junto al texto legal; no van en columnas. */
			readonly items?: readonly UIFooterItem[]
			/**
			 * Nombre accesible de la navegación de las columnas (`aria-label`); por defecto, el de los mensajes de UI.
			 */
			readonly label?: string
			/**
			 * `aria-label` de la fila de enlaces `items`, que es otra navegación y necesita su propio nombre. Por
			 * defecto, «Enlaces legales»; sin `groups`, la fila usa `label`.
			 *
			 * @since 1.16.0
			 */
			readonly legalLabel?: string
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
			 * las clases de `ui.inner`.
			 *
			 * @since 1.16.0
			 * @example `<UIFooter width="xl" gutter="none" bind:ui="{ inner: 'site-footer-inner' }" />`
			 */
			readonly gutter?: UIContainerGutter
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
