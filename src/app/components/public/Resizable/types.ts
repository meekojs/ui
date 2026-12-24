import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/** Hacia dónde se reparten los paneles de `<UIResizable>`: en columnas (`horizontal`) o en filas (`vertical`). */
export type UIResizableOrientation = 'horizontal' | 'vertical'

/**
 * Un panel de `<UIResizable>`. Los tamaños son porcentajes del grupo entero; si los `defaultSize` no suman 100 se
 * escalan hasta sumarlos.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const panels: UIResizablePanel[] = [
 * 	{ id: 'files', defaultSize: 25, minSize: 15, maxSize: 40, collapsible: true },
 * 	{ id: 'editor', defaultSize: 75 },
 * ]
 * ```
 */
export interface UIResizablePanel {
	/** Identifica el panel: es el nombre de su snippet, `panel-<id>`, y la base de su `id` en el documento. Único en el grupo. */
	readonly id: string
	/** Tamaño inicial, en porcentaje del grupo. */
	readonly defaultSize: number
	/** Tamaño mínimo mientras está abierto, en porcentaje; `0` por defecto. */
	readonly minSize?: number
	/** Tamaño máximo, en porcentaje; `100` por defecto. */
	readonly maxSize?: number
	/**
	 * Puede plegarse del todo: arrastrar su separador por debajo de la mitad de `minSize`, o pulsar `Enter` sobre él, lo
	 * lleva a cero; arrastrar o usar las flechas en el otro sentido, o `Enter` de nuevo, lo abre.
	 */
	readonly collapsible?: boolean
	/** Nombre del panel para el nombre accesible de su separador («Redimensionar {label}»); sin él, su `id`. */
	readonly label?: string
}

/**
 * Snippets de `<UIResizable>`: `panel-<id>` es el contenido del panel con ese `id` y `panel`, el de los que no tienen el
 * suyo. Ambos reciben el panel y su tamaño actual en porcentaje.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIResizable bind:panels="panels">
 * 	<snippet name="panel-files">Archivos</snippet>
 * 	<snippet name="panel" params="panel, size">{panel.id}: {Math.round(size)} %</snippet>
 * </UIResizable>
 * ```
 */
export interface ResizableSnippets {
	/** El contenido del panel con ese `id`. */
	[id: `panel-${string}`]: [panel: UIResizablePanel, size: number]
	/** Contenido de los paneles sin su propio `panel-<id>`. */
	panel?: [panel: UIResizablePanel, size: number]
}

/**
 * Paneles que se redimensionan arrastrando los separadores que hay entre ellos, como un explorador de archivos junto a
 * un editor. Para una lista y un detalle que en móvil se ven de uno en uno, `UISplitView`.
 *
 * Los tamaños son porcentajes y el modelo `model:sizes` es la lista, en el orden de `panels`. Un separador mueve sólo
 * el par que toca. Sin JavaScript los paneles se ven con sus tamaños por defecto (o los del modelo, que el servidor
 * conoce). Con `orientation="vertical"` el grupo necesita una altura. Con `storageKey` los tamaños se guardan en
 * `localStorage` y se restauran al hidratar, así que si difieren de los iniciales la maquetación salta una vez.
 *
 * **Accesibilidad.** Cada separador es un `role="separator"` con `aria-valuenow`, mínimo, máximo y `aria-controls`,
 * llamado con el `label` del panel anterior. Las flechas lo mueven `step`, `Inicio` y `Fin` van a los límites y `Enter`
 * pliega o despliega un panel plegable. Un panel plegado queda `inert`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIResizable model:sizes="sizes" bind:panels="panels" class="editor">
 * 	<snippet name="panel-files">Archivos</snippet>
 * 	<snippet name="panel-editor">Editor</snippet>
 * </UIResizable>
 * ```
 */
export type UIResizableProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'panel' | 'handle' | 'grip',
		{
			/** Los paneles, en orden. Con uno solo no hay separadores. */
			readonly panels: readonly UIResizablePanel[]
			/**
			 * Disposición: `horizontal` (por defecto), los paneles uno al lado de otro con separadores verticales, o
			 * `vertical`, uno encima de otro. Es la dirección en la que se reparten los paneles, no la del separador.
			 */
			readonly orientation?: UIResizableOrientation
			/** Cuánto mueve el separador cada flecha, en porcentaje; `5` por defecto. */
			readonly step?: number
			/**
			 * Clave de `localStorage` donde se guardan los tamaños al soltar el separador o usar el teclado, y de donde
			 * se leen al hidratar. Un valor que no encaja con los paneles se ignora.
			 */
			readonly storageKey?: string
			/** Dibuja una pastilla en el centro de cada separador, para que se vea que se puede arrastrar. */
			readonly grip?: boolean
			/** Los separadores no se pueden arrastrar ni enfocar. */
			readonly disabled?: boolean
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
