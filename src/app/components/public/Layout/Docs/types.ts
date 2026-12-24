import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'

/**
 * El armazón de una documentación: la navegación, el artículo y su índice, en columnas. Para un blog, `<UILayoutBlog>`.
 *
 * El contenido es la `<UIPage>` de cada página. Por debajo de 75rem se oculta `aside`, y por debajo de 54rem,
 * `sidebar`: ahí se ve `bar`, una barra fija para el botón de un `<UIDrawer>` con la navegación. Los demás atributos,
 * como `lang` y `dir`, llegan a la raíz.
 *
 * **Accesibilidad.** Lleva un enlace para saltar al contenido, el único `<main>` lo pinta `<UIPage>` y el índice va en
 * un `<aside>`. La columna de `sidebar` es un `<div>`: pon dentro una navegación, como `<UINavigationTree>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UILayoutDocs>
 * 	<snippet name="header"><SiteNavbar /></snippet>
 * 	<snippet name="sidebar"><UINavigationTree bind:groups="groups" /></snippet>
 * 	<MeekoOutlet />
 * </UILayoutDocs>
 * ```
 */
export type UILayoutDocsProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'notices' | 'bar' | 'body' | 'sidebar' | 'main' | 'aside',
		{
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
