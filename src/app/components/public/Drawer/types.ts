import type { UIPartProps } from '../../../types/theme'
import type { ModalDismissReason } from '../Modal/types'

/**
 * Cómo se cierra un `<UIDrawer>`: `any` con Escape o al pulsar fuera, `closerequest` sólo con Escape
 * y `none` sólo desde el propio panel. Es el atributo nativo `closedby` de `<dialog>`.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const closedBy: UIDrawerClosedBy = 'closerequest'
 * ```
 */
export type UIDrawerClosedBy = 'any' | 'closerequest' | 'none'

/**
 * Lado de un `<UIDrawer>`, en orden lógico: `start` es la izquierda en un documento LTR y la derecha
 * en uno RTL.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const side: UIDrawerSide = 'end'
 * ```
 */
export type UIDrawerSide = 'start' | 'end'

/**
 * `<UIDrawer>` es un panel lateral sobre un `<dialog>` modal nativo, a toda la altura: el menú en un móvil, unos
 * filtros o el detalle de una fila sin salir de la página. Para una decisión o un formulario corto en el centro,
 * `<UIModal>`; para algo pequeño anclado a un botón que no bloquea, `<UIPopover>`; para una vista previa al señalar,
 * `<UIHoverCard>`.
 *
 * Se abre con el modelo, con el botón de `triggerLabel` o con el snippet `trigger`; sin ninguno de los dos no pinta
 * botón. Ese botón usa `command`, así que abre también sin JavaScript en los navegadores que lo admiten. Seguir un
 * enlace de dentro lo cierra (`closeOnNavigate`). Con un dedo o un lápiz se cierra arrastrándolo hacia su borde, salvo
 * con `closedBy="none"`. Como raíz de un componente `Modal…` abierto con `useModal().open()` se abre solo y
 * `useModalInstance()` lo cierra.
 *
 * Su ancho es `--ui-drawer-width`; en una pantalla estrecha se recorta para dejar siempre un margen, y respeta las
 * zonas seguras del dispositivo.
 *
 * **Accesibilidad.** `title` es un `<h2>` que nombra el diálogo. Al abrirse, el foco va al control con `autofocus` o al
 * primero del contenido y del pie, y al botón de cierre si no hay otro. La página queda inerte, `Esc` y un clic fuera
 * lo cierran según `closedBy`, y el foco vuelve a donde estaba.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIDrawer title="Contenidos" triggerLabel="Contenidos" model="menuOpen">
 * 	<UINavigationTree bind:groups="groups" />
 * </UIDrawer>
 * ```
 */
export type UIDrawerProps = UIPartProps<
	'base' | 'trigger' | 'panel' | 'heading' | 'title' | 'close' | 'body' | 'footer',
	{
		/** Título visible y nombre accesible del panel. */
		readonly title: string
		/** `id` del `<dialog>`; por defecto, uno generado. */
		readonly id?: string
		/** Lado por el que entra; `"start"` por defecto. */
		readonly side?: UIDrawerSide
		/** Texto del botón que abre el panel. Sin él ni el snippet `trigger`, no hay botón. */
		readonly triggerLabel?: string
		/** Nombre accesible del botón de cierre; por defecto, `drawer.close` de `ui.messages`. */
		readonly closeLabel?: string
		/** Cómo se cierra el panel; `"any"` por defecto. */
		readonly closedBy?: UIDrawerClosedBy
		/**
		 * Se consulta antes de cerrar el panel con Escape, un clic fuera o el botón de cierre; si devuelve `false` (o una
		 * promesa que resuelve `false`) el panel sigue abierto. Recibe el motivo (`escape`, `backdrop` o `button`; nunca
		 * `native`). Cambiar `model` desde fuera, seguir un enlace con `closeOnNavigate` o un cierre nativo no pasan por aquí.
		 *
		 * @since 1.16.0
		 * @example `<UIDrawer model="open" title="Filtros" bind:beforeDismiss="() => !dirty.value">…</UIDrawer>`
		 */
		readonly beforeDismiss?: (reason: ModalDismissReason) => boolean | Promise<boolean>
		/** Seguir un enlace del panel lo cierra; `true` por defecto. */
		readonly closeOnNavigate?: boolean
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): el panel es un
		 * sólido de ese color, con el texto que más contraste le da, y lo que lleva dentro toma colores derivados de
		 * él, en lugar de los de la superficie elevada. Va en `--ui-surface-source`, con la clase `ui-surface`.
		 *
		 * @since 1.15.0
		 * @example `<UIDrawer title="Menú" surface="#7c3aed">…</UIDrawer>`
		 */
		readonly surface?: string
		/**
		 * Monta el contenido la primera vez que se abre, en lugar de con la página, y lo conserva al cerrar. Lo que
		 * carga (`await useApi(…)` en un componente del contenido) se pide entonces, con el snippet `loading` mientras
		 * llega. Sin ella, el contenido va en el HTML del servidor.
		 *
		 * @since 2.1.0
		 * @example `<UIDrawer model="open" title="Editar" lazy><EditForm bind:id="id" /></UIDrawer>`
		 */
		readonly lazy?: boolean
		/**
		 * Milisegundos que espera antes de pintar `loading`, para que una carga rápida no parpadee; 0 por defecto.
		 *
		 * @since 2.1.0
		 */
		readonly loadingDelay?: number
		/** Clases adicionales del `<dialog>`; equivale a `ui.base`. */
		readonly class?: string
	}
>
