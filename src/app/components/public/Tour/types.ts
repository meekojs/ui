import type { UIPartProps } from '../../../types/theme'
import type { PopoverPlacement } from '../Popover/types'

/**
 * Un paso de `<UITour>`: el elemento que resalta y lo que cuenta de él.
 *
 * @since 2.1.0
 * @example
 * ```ts
 * const items: readonly UITourItem[] = [
 * 	{ title: 'Te damos la bienvenida', description: 'Un vistazo de un minuto.' },
 * 	{ target: '#new-project', title: 'Crea tu primer proyecto', placement: 'right' },
 * ]
 * ```
 */
export interface UITourItem {
	/** Selector CSS del elemento que se resalta. Sin él, el panel va en el centro: una bienvenida o un cierre. */
	readonly target?: string
	/** Título del paso y nombre accesible del diálogo mientras se ve. */
	readonly title: string
	/** Texto bajo el título; para un contenido con formato, el snippet `step`. */
	readonly description?: string
	/** Dónde va el panel respecto al elemento; `"bottom"` por defecto. Si no cabe, pasa a otro lado. */
	readonly placement?: PopoverPlacement
}

/**
 * Cómo terminó un `<UITour>`: `finish` (el botón del último paso), `skip` (el botón Omitir) o `dismiss` (Escape o el gesto
 * de volver).
 *
 * @since 2.1.0
 */
export type UITourCloseReason = 'finish' | 'skip' | 'dismiss'

/**
 * Snippets de `<UITour>`.
 *
 * @since 2.1.0
 * @example
 * ```html
 * <UITour model="open" bind:items="items">
 * 	<snippet name="step" params="item, index"><img bind:src="images[index]" alt="" /><p>{item.description}</p></snippet>
 * </UITour>
 * ```
 */
export interface UITourSnippets {
	/** Contenido de cada paso, en lugar de su `description`. Recibe el paso y su posición en `items`. */
	step?: [item: UITourItem, index: number]
}

/**
 * `<UITour>` es un recorrido guiado que resalta, uno tras otro, elementos de la pantalla. Para una ayuda que se
 * consulta cuando hace falta usa `<UIHint>` o `<UIPopover>`, que no detienen a nadie.
 *
 * `model` lo abre y `model:step` es el paso actual, su posición en `items`; vuelve a `0` cuando la persona lo termina,
 * lo omite o lo descarta, no al cerrarlo tú desde `model`. Al abrirse deja fuera los pasos cuyo elemento no está o no
 * se ve (una barra lateral plegada en un móvil), y si no queda ninguno no se abre. Con `storageKey` se abre solo la
 * primera vez. Sin JavaScript no aparece.
 *
 * El panel mide `--ui-tour-width` como mucho y se recorta en pantallas estrechas. Se coloca donde diga `placement` o en
 * otro lado donde quepa; si no cabe en ninguno, va abajo, sobre lo resaltado. El elemento se lleva a la vista si hace
 * falta.
 *
 * **Accesibilidad.** Es un diálogo modal: el resto de la página queda inerte. En cada paso el foco va a su título, que
 * nombra el diálogo y se describe con el progreso y el texto; con `Tab` se llega a los botones. `Esc` o el gesto de
 * volver lo descartan, un clic fuera no, y al cerrarse el foco vuelve a donde estaba. Los textos de los botones son
 * `tour` de `ui.messages`.
 *
 * @since 2.1.0
 * @example
 * ```html
 * <UITour storageKey="tour-inicio" bind:items="[{ target: '#new-project', title: 'Crea tu primer proyecto' }]" />
 * ```
 */
export type UITourProps = UIPartProps<
	'base' | 'highlight' | 'panel' | 'title' | 'description' | 'footer' | 'progress' | 'actions',
	{
		/** Los pasos, en orden. */
		readonly items: readonly UITourItem[]
		/**
		 * Clave de `localStorage` donde se anota que ya se vio: con ella, el recorrido se abre solo la primera vez y no vuelve
		 * a hacerlo en ese navegador, se termine o se omita. Para recordarlo por cuenta, guárdalo en `close` y abre con `model`.
		 */
		readonly storageKey?: string
		/** Clases adicionales del `<dialog>`; equivale a `ui.base`. */
		readonly class?: string
	}
>
