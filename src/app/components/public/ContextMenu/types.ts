import type { UIPartProps } from '../../../types/theme'
import type { UIMenuEntry, UIMenuItem } from '../Menu/types'

/**
 * Snippets de `<UIContextMenu>`: `default` es la zona que abre el menú y `item` pinta el interior de cada ítem de
 * `items` (por defecto, su icono, su texto y su atajo con `<UIKbd>`).
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIContextMenu bind:items="items">
 *   <p>Haz clic derecho aquí</p>
 *   <snippet name="item" params="item"><strong>{item.label}</strong></snippet>
 * </UIContextMenu>
 * ```
 */
export interface ContextMenuSnippets {
	/** La zona: lo que rodea el menú. Un clic derecho o `Mayús+F10` dentro de ella lo abre. */
	default?: []
	/** El interior de un ítem de `items`, en lugar de su icono, su texto y su atajo. */
	item?: [item: UIMenuItem]
}

/**
 * Lo que `<UIContextMenu>` expone a una `ref:` del padre: abrir el menú en unas coordenadas y cerrarlo desde código.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const menu = useElementRef("menu");
 * function openAtOrigin(): void { menu.value?.openAt(0, 0); }
 * ```
 */
export interface ContextMenuExposed {
	/** Abre el menú con su esquina superior izquierda en las coordenadas de la ventana (`clientX`, `clientY`). */
	openAt(x: number, y: number): void
	/** Cierra el menú y devuelve el foco a donde estaba. */
	close(): void
}

/**
 * `<UIContextMenu>` es la lista de `<UIMenu>` abierta sobre una zona, en el punto donde se pide: con el clic derecho,
 * con la tecla Menú o `Mayús+F10` y, en una pantalla táctil, con un toque largo de medio segundo sin mover el dedo. Es
 * un atajo que no se descubre solo: cada acción tiene que estar también en otro sitio, por ejemplo en un `<UIMenu>` con
 * su botón.
 *
 * El modelo por defecto lo abre y lo cierra, y un `ref:` expone `openAt(x, y)` y `close()`. En un campo de texto de la
 * zona sigue saliendo el menú del navegador, igual que con `disabled`. Sin JavaScript sólo está el del navegador. La
 * lista se coloca donde quepa.
 *
 * **Accesibilidad.** La lista tiene `role="menu"` y el nombre de `label`. Para llegar con el teclado, el foco tiene que
 * estar dentro de la zona: si su contenido no tiene nada enfocable, pon `focusable`. Al abrirse, el foco va al primer
 * ítem; las flechas, `Inicio`, `Fin` y las letras recorren la lista. Elegir un ítem, `Esc` o un clic fuera la cierran,
 * y el foco vuelve a donde estaba en la zona.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIContextMenu bind:items="[
 *   { label: 'Renombrar', shortcut: 'F2', onSelect: rename },
 *   { separator: true },
 *   { label: 'Eliminar', color: 'danger', onSelect: remove },
 * ]">
 *   <p>Haz clic derecho aquí</p>
 * </UIContextMenu>
 * ```
 */
export type UIContextMenuProps = UIPartProps<
	'base' | 'anchor' | 'menu',
	{
		/** Ítems y separadores, en orden: los mismos que los de `<UIMenu>`. */
		items?: readonly UIMenuEntry[]
		/** `aria-label` de la lista; por defecto, el texto `contextMenu.label` de los mensajes («Menú contextual»). */
		label?: string
		/** Con `true`, el menú no se abre y el clic derecho conserva el del navegador. */
		disabled?: boolean
		/** Con `true`, la zona entra en el orden de tabulación (`tabindex="0"`) y muestra el foco, para llegar al menú con el teclado aunque su contenido no tenga nada enfocable. */
		focusable?: boolean
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`) en lugar de la
		 * superficie elevada de la lista; véase `UIMenu`.
		 */
		surface?: string
		/** Clases adicionales de la zona; equivale a `ui.base`. */
		class?: string
	}
>
