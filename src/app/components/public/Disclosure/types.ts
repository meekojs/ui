import type { UIParts } from '../../../types/theme'

/**
 * Un bloque que se pliega y se despliega bajo un título, para detalles u opciones que no hacen falta de entrada. Para
 * varios seguidos, `UIAccordion`.
 *
 * Es un `<details>` nativo: se abre sin JavaScript y su contenido se conserva en el documento, así que un formulario
 * envía sus campos aunque esté plegado (salvo con `lazy`). Un contenido que carga (`await useApi(…)` en un componente
 * de dentro) muestra un esqueleto o el snippet `loading` mientras llega, y un aviso con «Reintentar» o el snippet
 * `error` si falla; el estado de carga se activa con `lazy` o con uno de esos snippets.
 *
 * **Accesibilidad.** El `<summary>` es el control, con `summary` como nombre, y se abre con el teclado.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIDisclosure summary="Añadir un comentario" bind:open="Boolean(comment.value)">
 * 	<UITextarea model="comment" />
 * </UIDisclosure>
 * ```
 */
export type UIDisclosureProps = UIParts<'base' | 'summary' | 'body'> & {
	/** El título que se ve siempre y que abre y cierra el bloque. */
	summary: string
	/**
	 * Abierto; el lector puede cambiarlo después. Es un modelo (`model:open`): al abrir o cerrar el `<details>`, o al
	 * cerrarlo el navegador porque se abre otro de su `name`, el modelo se actualiza; sin modelo, y como prop suelta,
	 * sigue valiendo como estado inicial.
	 *
	 * @since 1.16.0 (modelo; la prop existe desde 1.8.0)
	 * @example `<UIDisclosure summary="Envío" model:open="open" />`
	 */
	open?: boolean
	/**
	 * Nombre del grupo exclusivo del `<details>` nativo: al abrir uno, el navegador cierra los demás con el mismo
	 * `name` de la página, sin JavaScript. Sirve para componer a mano un acordeón; `<UIAccordion>` ya lo hace.
	 *
	 * @since 1.15.0
	 * @example `<UIDisclosure summary="Envío" name="faq" />`
	 */
	name?: string
	/**
	 * Monta el contenido la primera vez que se abre, en lugar de con la página, y lo conserva al cerrar. Lo que carga
	 * (`await useApi(…)` en un componente del contenido) se pide entonces, con el snippet `loading` mientras llega. Sin
	 * ella, el contenido va en el HTML del servidor. Con `lazy`, un formulario plegado no envía sus campos hasta abrirlo.
	 *
	 * @since 2.2.0
	 * @example `<UIDisclosure summary="Historial" lazy><ActivityLog /></UIDisclosure>`
	 */
	lazy?: boolean
	/**
	 * Milisegundos que espera antes de pintar `loading`, para que una carga rápida no parpadee; 0 por defecto.
	 *
	 * @since 2.2.0
	 */
	loadingDelay?: number
	/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
	class?: string
}
