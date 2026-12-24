import type { UINavigationLink } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Un paso de `<UIBreadcrumb>`. Sin destino, es sólo texto.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const items: UIBreadcrumbItem[] = [{ label: 'Inicio', to: '/' }, { label: 'useSignal' }]
 * ```
 */
export type UIBreadcrumbItem =
	| UINavigationLink
	| {
			/** Texto visible. */
			readonly label: string
			/** Marca el paso como página actual; por defecto, el último. */
			readonly current?: boolean
			readonly href?: undefined
			readonly to?: undefined
	  }

/**
 * La ruta de migas hasta la página actual, para webs con varios niveles. Para moverse entre secciones del mismo nivel,
 * `UINavigationTabs`.
 *
 * El último paso es la página actual salvo que otro diga `current`, y la actual se pinta como texto aunque tenga
 * destino. Un paso sin `to` ni `href` también es texto. Sin pasos no pinta nada.
 *
 * **Accesibilidad.** Es un `<nav>` con una lista ordenada; su nombre es `label` o, sin él, el de los mensajes de UI. La
 * página actual lleva `aria-current="page"` y las barras que separan los pasos no se leen.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIBreadcrumb bind:items="[{ label: 'Referencia', to: '/docs/reference' }, { label: 'useSignal' }]" />
 * ```
 */
export type UIBreadcrumbProps = UIPartProps<
	'base' | 'list' | 'item' | 'link' | 'current',
	{
		/** Los pasos, del más general al actual: cada uno con su `label` y, para que sea un enlace, `to` o `href`. */
		readonly items: readonly UIBreadcrumbItem[]
		/** Nombre accesible de la navegación (`aria-label`), en lugar del de los mensajes de UI. */
		readonly label?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
