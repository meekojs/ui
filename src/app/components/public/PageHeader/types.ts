import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/**
 * Aspecto de `<UIPageHeader>`: `docs`, con una línea bajo la descripción; `dashboard`, compacto, para un panel; y
 * `landing`, con el título grande de una portada.
 *
 * @since 2.0.0
 */
export type UIPageHeaderLayout = 'docs' | 'dashboard' | 'landing'

/**
 * Encabezado de una página, con su título, descripción, ruta de migas y acciones. Para el encabezado de una sección
 * dentro de la página, `UISectionHeader`.
 *
 * `layout` elige `docs`, con una línea bajo la descripción; `dashboard`, compacto; o `landing`, con el título grande de
 * una portada. Los demás atributos (`id`, `data-*`, `lang`…) llegan a la raíz.
 *
 * **Accesibilidad.** Pinta un `<header>` con el `<h1>` de la página: usa uno solo. `headingId` pone un `id` al título
 * para nombrar con él una región.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIPageHeader title="Fuentes" description="Lo que se publica en la documentación." layout="dashboard">
 * 	<snippet name="actions"><UIButton>Añadir</UIButton></snippet>
 * </UIPageHeader>
 * ```
 */
export type UIPageHeaderProps = Omit<ElementAttributes<'header'>, 'class' | 'title'> &
	UIPartProps<
		'base' | 'row' | 'text' | 'title' | 'description' | 'actions',
		{
			/** El texto del `<h1>`; para un título con marcado, el snippet `title`, que lo sustituye. */
			readonly title?: string
			/** `id` del `<h1>`, para enlazarlo con `aria-labelledby`. */
			readonly headingId?: string
			/** Texto bajo el título. */
			readonly description?: string
			/** Disposición de la página, que fija el tamaño del título y el borde; `"docs"` por defecto. */
			readonly layout?: UIPageHeaderLayout
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
