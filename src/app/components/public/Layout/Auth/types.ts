import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'
import type { UIContainerGutter, UIContainerSize } from '../../Container/types'

/** Disposición de `<UILayoutAuth>`: el formulario centrado en la ventana, o en una mitad con un panel en la otra. */
export type UILayoutAuthLayout = 'centered' | 'split'

/** Lado del panel `aside` de `<UILayoutAuth>` con `layout="split"`. */
export type UILayoutAuthAsideSide = 'start' | 'end'

/** Superficie del formulario de `<UILayoutAuth>`: sin marco, o sobre una tarjeta. */
export type UILayoutAuthVariant = 'plain' | 'card'

/** Alineación del texto de la marca, el encabezado y el pie de `<UILayoutAuth>`. */
export type UILayoutAuthAlign = 'start' | 'center'

/**
 * El armazón de las pantallas de acceso: iniciar sesión, registro, recuperar la contraseña o un primer paso de
 * bienvenida. Centra el formulario en una columna estrecha, a toda la altura de la ventana; para una web con cabecera y
 * pie, `<UILayoutDefault>`.
 *
 * El formulario es la `<UIPage>` de cada página. Con `layout="split"` y el snippet `aside`, desde 75rem la pantalla son
 * dos mitades; por debajo el panel se oculta. `asideSide` cambia su lado, no el orden del documento, y `variant="card"`
 * pone el formulario en una tarjeta.
 *
 * El ancho de la columna es `--ui-layout-auth-width` (26rem) o, con `width`, el de `<UIContainer>`. Los demás
 * atributos, como `lang` y `dir`, llegan a la raíz.
 *
 * **Accesibilidad.** Lleva un enlace para saltar al contenido, y el único `<main>` lo pinta `<UIPage>`. La franja
 * `header` no es un landmark, y `aside` es un `<aside>`.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UILayoutAuth variant="card">
 * 	<snippet name="brand"><UILink href="/">Meeko</UILink></snippet>
 * 	<UIPage>
 * 		<h1>Iniciar sesión</h1>
 * 		<form>…</form>
 * 	</UIPage>
 * 	<snippet name="footer">¿No tienes cuenta? <UILink href="/registro">Regístrate</UILink></snippet>
 * </UILayoutAuth>
 * ```
 */
export type UILayoutAuthProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'body' | 'column' | 'header' | 'main' | 'panel' | 'brand' | 'heading' | 'content' | 'footer' | 'aside',
		{
			/**
			 * Disposición: `centered` (el formulario en la ventana) o `split` (dos mitades desde 75rem, con el snippet
			 * `aside`); `"centered"` por defecto.
			 */
			readonly layout?: UILayoutAuthLayout
			/** Lado del panel `aside` con `layout="split"`: `start` o `end`; `"end"` por defecto. Sólo cambia las columnas, no el orden del documento. */
			readonly asideSide?: UILayoutAuthAsideSide
			/**
			 * Superficie del formulario: `plain` o `card` (una tarjeta sobre un fondo tenue, con el pie fuera); `"plain"`
			 * por defecto.
			 */
			readonly variant?: UILayoutAuthVariant
			/** Ancho máximo de la columna del formulario, el de `<UIContainer>`; sin él, `--ui-layout-auth-width` (26rem). */
			readonly width?: UIContainerSize
			/** Margen lateral mínimo, el de `<UIContainer>`; `"md"` por defecto. */
			readonly gutter?: UIContainerGutter
			/** Alineación del texto de la marca, el encabezado y el pie: `start` o `center`; `"center"` por defecto. */
			readonly align?: UILayoutAuthAlign
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
