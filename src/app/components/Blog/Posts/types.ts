import type { UIPartProps } from '../../../types/theme'
import type { UIBlogPost } from '../types'

/** Disposición de `UIBlogPosts`: `list`, en filas, o `grid`, en tarjetas. */
export type UIBlogPostsLayout = 'list' | 'grid'

/**
 * Snippets de `<UIBlogPosts>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIBlogPosts bind:posts="posts"><snippet name="empty">Nada con esa etiqueta. <a href="/blog">Ver todas</a></snippet></UIBlogPosts>
 * ```
 */
export interface UIBlogPostsSnippets {
	/** Lo que se ve sin entradas, en lugar de `emptyText`. */
	empty?: []
}

/**
 * El listado de entradas de un blog, con la imagen, los datos, el título, el resumen y las etiquetas de cada una. Para
 * la entrada entera, `<UIBlogArticle>`.
 *
 * Toda la entrada lleva a su página, y el autor y las etiquetas con destino siguen siendo enlaces propios. `layout` las
 * pone en filas (`list`) o en tarjetas (`grid`) y `featured` destaca la primera. La disposición depende del ancho del
 * listado, no del de la ventana.
 *
 * **Accesibilidad.** Es una lista de `<article>`. El enlace de cada entrada es su título, así que un lector de pantalla
 * oye sólo ese texto como nombre; `label` nombra la lista y `headingLevel` ajusta el nivel de los títulos.
 *
 * @since 2.0.0
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIPage>
 * 	<UIPageHeader title="Blog" />
 * 	<UIBlogPosts featured label="Entradas" bind:posts="posts" />
 * </UIPage>
 * ```
 */
export type UIBlogPostsProps = UIPartProps<
	'base' | 'list' | 'item' | 'image' | 'text' | 'title' | 'link' | 'description' | 'empty' | 'meta' | 'author' | 'tags',
	{
		/** Las entradas, en orden. */
		readonly posts: readonly UIBlogPost[]
		/** Cómo se ponen: `"list"` (por defecto), en filas, o `"grid"`, en tarjetas. */
		readonly layout?: UIBlogPostsLayout
		/** Destaca la primera, con su imagen a todo el ancho y el título mayor; `false` por defecto. */
		readonly featured?: boolean
		/** Nivel del título de cada entrada; `2` por defecto. */
		readonly headingLevel?: 2 | 3 | 4
		/** `aria-label` del listado. */
		readonly label?: string
		/** Texto sin entradas; por defecto, `blog.empty` de los mensajes. */
		readonly emptyText?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
