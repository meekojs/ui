import type { UILinkTarget } from '../../../types/navigation'
import type { UIPartProps } from '../../../types/theme'

/**
 * Recorre una lista larga: cargando más o por páginas numeradas. Para ir a la página anterior y siguiente de un
 * documento, `UIPageNavigation`.
 *
 * Por defecto es **cargar más**: el recuento y una acción que emite `loadMore` o, con `moreLink`, es un enlace que
 * funciona sin JavaScript (un cursor en la URL). Con `pageCount` o `pageSize` es **numerada**: anterior, siguiente, los
 * números con elipsis y, con `edges`, la primera y la última. La página va en el modelo `page` (`model:page`) y cada
 * cambio emite `change`; con `pageLink` las páginas son enlaces, que navegan sin JavaScript. No guarda nada en la URL
 * por su cuenta.
 *
 * Si `total` se reduce y la página queda fuera, el modelo pasa a la última. Sin recuento, acción, páginas ni snippet no
 * pinta nada.
 *
 * **Accesibilidad.** Es un `<nav>` llamado `label` o el de los mensajes de UI. El recuento es un `role="status"`, la
 * página actual lleva `aria-current="page"` y con `busy` los controles conservan el foco. Se recorre con el tabulador,
 * y si el botón pulsado va a desactivarse, el foco pasa a su vecino.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIPagination bind:shown="rows.value.length" bind:total="total" bind:busy="loading.value" on:loadMore="load" />
 * <UIPagination model:page="page" bind:total="total" bind:pageSize="20" />
 * ```
 */
export type UIPaginationProps = UIPartProps<
	'base' | 'count' | 'action' | 'list' | 'item' | 'page' | 'control' | 'icon' | 'ellipsis',
	{
		/** Elementos visibles. */
		readonly shown?: number
		/** Total de elementos. */
		readonly total?: number
		/** Texto del recuento, ya formateado; gana sobre `shown` y `total`. */
		readonly countText?: string
		/** Hay más que cargar; por defecto, si `shown` es menor que `total`. */
		readonly hasMore?: boolean
		/**
		 * Hay una carga en curso: la acción (o, en el modo numerado, cada página y control) se anuncia ocupada
		 * con `aria-disabled`, conserva el foco e ignora los clics.
		 */
		readonly busy?: boolean
		/** Destino de la acción, si es un enlace. */
		readonly moreLink?: UILinkTarget
		/** Texto de la acción. */
		readonly loadMoreLabel?: string
		/** Texto de la acción con `busy`. */
		readonly loadingLabel?: string
		/**
		 * Número de páginas; activa el modo numerado. Sin él, con `pageSize`, se calcula de `total`.
		 *
		 * @since 1.10.0
		 */
		readonly pageCount?: number
		/**
		 * Elementos por página; activa el modo numerado. Con `total`, da el número de páginas y el recuento
		 * «11–20 de 57».
		 *
		 * @since 1.10.0
		 */
		readonly pageSize?: number
		/**
		 * Modo numerado: páginas vecinas de la actual a cada lado, antes de una elipsis. Por defecto, `1`.
		 *
		 * @since 1.10.0
		 */
		readonly siblings?: number
		/**
		 * Modo numerado: añade los controles de la primera y la última página.
		 *
		 * @since 1.10.0
		 */
		readonly edges?: boolean
		/**
		 * Modo numerado: el destino de cada página. Con él, las páginas son enlaces (`href` o `to` con
		 * `params` y `search`), que navegan sin JavaScript; sin él, son botones que cambian el modelo `page`.
		 *
		 * @since 1.10.0
		 */
		readonly pageLink?: (page: number) => UILinkTarget
		/**
		 * Modo numerado: deshabilita las páginas y los controles.
		 *
		 * @since 1.10.0
		 */
		readonly disabled?: boolean
		/** `aria-label` de la navegación. */
		readonly label?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
