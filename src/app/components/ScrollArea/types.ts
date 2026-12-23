import type { ElementAttributes } from '@meekojs/meeko'

/**
 * Una caja que desplaza su contenido con la barra nativa, fina y con los colores del tema: un registro, una lista
 * dentro de un panel o una tabla ancha. No pasa el desplazamiento a la página al llegar a un extremo.
 *
 * Para que desplace necesita un alto: `maxHeight`, una clase de la app o el de su contenedor;
 * `orientation="horizontal"` desplaza hacia los lados dentro de su ancho. La barra lee `--ui-scroll-area-thumb` y
 * `--ui-scroll-area-track`. Los demás atributos llegan al `<div>`.
 *
 * **Accesibilidad.** Con `label` o `aria-labelledby` es un `role="region"` con `tabindex="0"`, y el teclado lo
 * desplaza: úsalo cuando dentro no haya nada enfocable, como un texto largo. Si ya hay enlaces o controles, el foco
 * llega por ellos.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIScrollArea label="Registro de cambios" maxHeight="md"><p>Un texto largo…</p></UIScrollArea>
 * <UIScrollArea orientation="horizontal"><UITable … /></UIScrollArea>
 * ```
 */
export type UIScrollAreaProps = Omit<ElementAttributes<'div'>, 'class'> & {
	/**
	 * Nombre de la región desplazable: la convierte en `role="region"` con `tabindex="0"` para que el teclado la
	 * alcance. Úsalo cuando el contenido no tenga nada enfocable.
	 */
	readonly label?: string
	/** Eje en que desplaza: `vertical`, `horizontal` o `both`; `"vertical"` por defecto. */
	readonly orientation?: 'vertical' | 'horizontal' | 'both'
	/**
	 * Alto máximo de la escala de tokens: `sm`, `md`, `lg`, `xl` o `none`, sin máximo; `"none"` por defecto, y
	 * entonces el alto lo da una clase o el contenedor.
	 */
	readonly maxHeight?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
	/** Clases adicionales del `<div>`: el borde, el radio o un alto propio. */
	readonly class?: string
}
