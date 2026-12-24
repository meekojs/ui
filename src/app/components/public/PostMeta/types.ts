import type { UIPartProps } from '../../../types/theme'
import type { UIBlogAuthor } from '../Blog/types'

/**
 * La línea de datos de una entrada de blog (autor, fecha y tiempo de lectura), la misma de `<UIBlogArticle>` y
 * `<UIBlogPosts>`, para una página que no usa ninguno de los dos, por ejemplo una con `<UIPageHeader>`.
 *
 * Pinta sólo los datos que hay y, sin ninguno, nada. La fecha se escribe en el idioma del documento, en UTC;
 * `dateLabel` la sustituye. Si el autor trae `href` o `to`, su nombre es un enlace.
 *
 * **Accesibilidad.** Es un `<div>` con texto; la fecha va en un `<time>` y el avatar del autor es decorativo.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIPostMeta date="2026-12-12" bind:author="{ name: 'Ana Pérez' }" bind:readingMinutes="4" />
 * ```
 */
export type UIPostMetaProps = UIPartProps<
	'base' | 'author',
	{
		/** Fecha de publicación en ISO 8601 (`2026-12-12`, o con hora). */
		readonly date?: string
		/** La fecha ya escrita, en lugar de la que da `date`. */
		readonly dateLabel?: string
		/** Quien firma: su `name` y, si quieres, `image` para el avatar y `href` o `to` para enlazarlo. */
		readonly author?: UIBlogAuthor
		/** Minutos de lectura, que se escriben en la frase de los mensajes de UI. */
		readonly readingMinutes?: number
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
