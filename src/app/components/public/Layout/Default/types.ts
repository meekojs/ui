import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'

/**
 * El armazón de una web normal a todo el ancho (portada, servicios, contacto): cabecera, contenido y pie, y una barra
 * lateral opcional. Para una página de venta sin navegación, `<UILayoutLanding>`; para un panel, `<UILayoutDashboard>`.
 *
 * El contenido es la `<UIPage>` de cada página, y su ancho lo decide ella, con `<UIContainer>` o `<UISection>`. El pie
 * queda abajo aunque la página sea corta, y la barra lateral se apila sobre el contenido por debajo de 54rem.
 *
 * La cabecera se queda arriba al desplazarse (`sticky`). Con `overlay` va transparente sobre el principio del
 * contenido: la primera sección reserva su alto con `offsetHeader` de `<UISection>` y, sobre un fondo oscuro,
 * `<UIHeader data-theme="dark">` da el texto claro. Con las dos, recupera su fondo al desplazarse; sin JavaScript sigue
 * transparente.
 *
 * **Accesibilidad.** Lleva un enlace para saltar al contenido. Las zonas son `<div>`: el landmark lo pone lo que llevan
 * dentro.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UILayoutDefault>
 * 	<snippet name="header"><UIHeader bind:brand="brand" /></snippet>
 * 	<snippet name="sidebar"><UISidebar bind:groups="groups" /></snippet>
 * 	<MeekoOutlet />
 * 	<snippet name="footer"><UIFooter bind:groups="groups" /></snippet>
 * </UILayoutDefault>
 * ```
 */
export type UILayoutDefaultProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'header' | 'body' | 'main' | 'footer',
		{
			/**
			 * La zona `header` se queda arriba al desplazarse; `true` por defecto.
			 *
			 * @since 2.0.0
			 */
			readonly sticky?: boolean
			/**
			 * La cabecera no ocupa sitio y queda, transparente y sin borde, encima del principio del contenido; `false` por
			 * defecto. La primera sección reserva su alto con `offsetHeader` de `<UISection>`; sobre un hero oscuro,
			 * `<UIHeader data-theme="dark">` da el texto claro. Con `sticky` es fija y recupera su fondo al desplazarse.
			 *
			 * @since 2.0.0
			 */
			readonly overlay?: boolean
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
