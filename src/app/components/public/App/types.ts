/**
 * `<UIApp>` envuelve la aplicación, una sola vez, y es donde se pintan los modales de `useModal()`, sus confirmaciones
 * y los avisos de `useToast()`. Sin él esos modales no tienen dónde abrirse. Un `<UIModal>` o un `<UIDrawer>` escritos
 * en una plantilla no lo necesitan.
 *
 * Los avisos se apilan abajo, al final de la línea, y se desplazan si no caben; mientras hay un modal abierto pasan
 * dentro de él, porque el resto de la página está inerte. Su ancho es `--ui-toast-width`; en una pantalla estrecha
 * ocupan todo el ancho, con las zonas seguras del dispositivo.
 *
 * **Accesibilidad.** La región de los avisos es `aria-live="polite"`: se anuncian sin mover el foco. Una confirmación
 * lleva el foco al botón que acepta, o al que rechaza si `color` es `danger`; `Esc`, el fondo y el botón de cierre la
 * resuelven con `false`, y el foco vuelve a donde estaba.
 *
 * @since 1.16.0 `toastMax`.
 * @example `<UIApp bind:toastMax="3"><MeekoOutlet /></UIApp>`
 * @internal
 */
export interface UIAppProps {
	/**
	 * Cuántos avisos de `useToast()` muestra el host a la vez; `5` por defecto. Al pasar de ahí cierra el más antiguo que
	 * no sea persistente (`duration: 0`), nunca el último añadido. `0` y `Infinity` quitan el límite; un valor negativo o
	 * `NaN` vuelve al de por defecto, y uno con decimales se redondea hacia abajo (mínimo 1). Si lo bajas con avisos a la
	 * vista, el host retira los que sobran al momento.
	 *
	 * @since 1.16.0
	 * @example `<UIApp bind:toastMax="3"><MeekoOutlet /></UIApp>`
	 */
	toastMax?: number
}
