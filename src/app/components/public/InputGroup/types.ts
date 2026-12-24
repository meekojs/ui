import type { ElementAttributes } from '@meekojs/meeko'

import type { UIRadius, UISize } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Tamaño de los complementos de un grupo de campo, de `xs` a `xl`: el del control que contiene. */
export type UIInputGroupSize = UISize
/** Radio del contorno de un grupo de campo, de `none` a `full`. */
export type UIInputGroupRadius = UIRadius

/**
 * Snippets de `<UIInputGroup>`: `default` es el control; `start` y `end` son los complementos de sus lados (el texto
 * `https://`, `€`, un icono, un `<UIButton>` o un `<UIIconButton>` pequeño); `top` y `bottom`, una fila encima o
 * debajo que ocupa todo el ancho (la barra de acciones de un `<UITextarea>`).
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIInputGroup>
 *   <snippet name="start">https://</snippet>
 *   <UIInput name="site" />
 *   <snippet name="end"><UIIconButton label="Copiar" icon="copy" size="xs" /></snippet>
 * </UIInputGroup>
 * ```
 */
export interface InputGroupSnippets {
	/** El control, en el centro de la caja: un `<UIInput>`, un `<UITextarea>`, un `<select>` o un `<UISelect>`. */
	default: []
	/** El complemento al inicio de la línea, antes del control: un texto, un icono o un botón. */
	start?: []
	/** El complemento al final de la línea, después del control: un texto, un icono o un botón. */
	end?: []
	/** Una fila de todo el ancho encima del control. */
	top?: []
	/** Una fila de todo el ancho debajo del control, como la barra de acciones de un área de texto. */
	bottom?: []
}

/**
 * Un campo con complementos dentro de su caja: un texto como `https://` o `€`, un icono o un botón, a los lados, encima
 * o debajo. Para botones y campos sueltos pegados en fila, `<UIButtonGroup>`.
 *
 * El grupo es el campo: pinta el borde, el fondo, el anillo del foco (cuando lo tiene el control, no un botón de un
 * complemento), el borde inválido, el tinte del autorrelleno y el estado deshabilitado, y el control de dentro
 * (`<UIInput>`, `<UITextarea>`, un `<select>` o un `<UISelect>`) deja los suyos. `size` es el de los complementos y
 * debe ser el mismo que el del control.
 *
 * **Accesibilidad.** Es un `<div>` sin papel y no cambia el nombre del control: lo pone el `<UIField>` que lo envuelve.
 * El texto de un complemento no forma parte de él; para que se lea al entrar en el campo, dale un `id` y pásalo en
 * `describedBy`. Un icono decorativo lleva `aria-hidden="true"`, y un botón, su nombre.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIField label="Sitio web" bind:id="'site'">
 *   <snippet name="default" params="id, describedBy">
 *     <UIInputGroup>
 *       <snippet name="start"><span id="site-prefix">https://</span></snippet>
 *       <UIInput bind:id="id" name="site" bind:describedBy="'site-prefix'" />
 *     </UIInputGroup>
 *   </snippet>
 * </UIField>
 * ```
 */
export type UIInputGroupProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'top' | 'start' | 'control' | 'end' | 'bottom',
		{
			/** Tamaño de los complementos, de `xs` a `xl`; `"md"` por defecto. Usa el mismo en el control. */
			size?: UIInputGroupSize
			/** Radio del contorno, de `none` a `full`; `"md"` por defecto. */
			radius?: UIInputGroupRadius
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
