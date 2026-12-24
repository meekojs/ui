import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../../Container/types'

/** Lado de la columna lateral de `<UILayoutBlog>`. */
export type UILayoutBlogAsideSide = 'start' | 'end'

/**
 * El armazón de un blog o de cualquier contenido editorial, para una entrada y para el listado. Es un
 * `<UILayoutDefault>` con una columna de lectura centrada y, si quieres, una lateral. Para una documentación con
 * navegación, `<UILayoutDocs>`.
 *
 * El contenido es la `<UIPage>` de cada página, con un `<UIBlogArticle>` o un `<UIBlogPosts>`. Desde 75rem, `aside` va
 * junto a la columna de lectura, fija bajo la cabecera; por debajo se oculta, salvo que des `asideLabel`, que la ofrece
 * en un plegable sobre el texto.
 *
 * `width` y `gutter` son los de `<UIContainer>` y dan el ancho de la columna de lectura (`md`, 48rem) y su margen. Los
 * demás atributos, como `lang` y `dir`, llegan a la raíz.
 *
 * **Accesibilidad.** Lleva el enlace para saltar al contenido. Las zonas `header` y `footer` son `<div>`: el landmark
 * lo pone lo que llevan dentro, como `<UIHeader>` y `<UIFooter>`.
 *
 * @since 1.16.0
 * @since 2.0.0 sin el snippet `heading` ni `headingSpan`: el título va en la página, con `<UIBlogArticle>` o `<UIPageHeader>`.
 * @example
 * ```html
 * <UILayoutBlog>
 * 	<snippet name="header"><UIHeader bind:brand="brand" bind:items="items" /></snippet>
 * 	<UIPage>
 * 		<UIBlogArticle title="Una entrada" description="Lo que cuenta." date="2026-12-12">
 * 			<UIProse>…</UIProse>
 * 		</UIBlogArticle>
 * 	</UIPage>
 * 	<snippet name="aside"><UITableOfContents bind:items="toc" /></snippet>
 * 	<snippet name="after"><UIPageNavigation bind:previous="previous" bind:next="next" /></snippet>
 * 	<snippet name="footer"><UIFooter bind:groups="groups" /></snippet>
 * </UILayoutBlog>
 * ```
 */
export type UILayoutBlogProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'header' | 'main' | 'footer' | 'body' | 'content' | 'aside' | 'after' | 'collapsible',
		{
			/** La zona `header` se queda arriba al desplazarse; `true` por defecto. */
			readonly sticky?: boolean
			/** Ancho de la columna de lectura, el de `<UIContainer>`; `"md"` (48rem) por defecto. */
			readonly width?: UIContainerSize
			/** Margen lateral mínimo, el de `<UIContainer>`; `"md"` por defecto. */
			readonly gutter?: UIContainerGutter
			/**
			 * Lado de la columna lateral (snippet `aside`): `start` o `end`; `"end"` por defecto. Por debajo de 75rem se
			 * oculta.
			 */
			readonly asideSide?: UILayoutBlogAsideSide
			/**
			 * Texto del plegable que, por debajo de 75rem, ofrece el snippet `aside` sobre la columna de lectura (por
			 * ejemplo, «En esta página»). Sin él, el `aside` se oculta sin más. El snippet se pinta dos veces (columna y
			 * plegable) y sólo se ve una.
			 *
			 * @since 2.0.0
			 * @example `<UILayoutBlog asideLabel="En esta página"><snippet name="aside"><UITableOfContents bind:items="toc" /></snippet>…</UILayoutBlog>`
			 */
			readonly asideLabel?: string
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
