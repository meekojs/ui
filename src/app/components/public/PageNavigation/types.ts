import type { UINavigationLink } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Los enlaces a la página anterior y a la siguiente de un documento o de un curso, al final del contenido. Para
 * recorrer una lista larga por páginas, `<UIPagination>`.
 *
 * Sin `previous` ni `next` no pinta nada. Los enlaces llevan `rel="prev"` y `rel="next"` salvo que traigan otro, y el
 * bloque queda fuera del índice de Pagefind. Funciona sin JavaScript.
 *
 * **Accesibilidad.** Es un `<nav>` llamado `label` o, sin él, el de los mensajes de UI. El nombre de cada enlace
 * incluye el texto «anterior» o «siguiente» y el de la página.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIPageNavigation bind:previous="{ label: 'Inicio', to: '/' }" bind:next="{ label: 'Rutas', to: '/routes' }" />
 * ```
 */
export type UIPageNavigationProps = UIPartProps<
	'base' | 'link' | 'hint' | 'label' | 'icon',
	{
		/** La página anterior: su `label` y su destino (`to` o `href`). */
		readonly previous?: UINavigationLink
		/** La página siguiente: su `label` y su destino (`to` o `href`). */
		readonly next?: UINavigationLink
		/** Nombre accesible de la navegación (`aria-label`), en lugar del de los mensajes de UI. */
		readonly label?: string
		/** Texto pequeño sobre el enlace anterior, en lugar del de los mensajes de UI. */
		readonly previousLabel?: string
		/** Texto pequeño sobre el enlace siguiente, en lugar del de los mensajes de UI. */
		readonly nextLabel?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
