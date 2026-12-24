import type { ElementAttributes, Snippet } from '@meekojs/meeko'

import type { UIColor } from '../../../lib/theme/look'
import type { UIParts } from '../../../types/theme'

/** Tratamiento visual de un aviso o una notificación: `soft`, `surface`, `outline` o `solid`. */
export type UIMessageVariant = 'soft' | 'surface' | 'outline' | 'solid'
/** Color de un aviso o una notificación; `auto` es el acento de la superficie en la que está. */
export type UIMessageColor = UIColor

/**
 * Aviso que forma parte de la página, con icono, título, texto, acciones y cierre opcionales: una incidencia, una
 * advertencia o el resultado de un formulario. Para un aviso que se va solo, `UIToast`; para una etiqueta de estado de
 * una o dos palabras, `UIBadge`.
 *
 * Sin `variant` ni `color` es `soft` y `neutral`, una superficie neutra con borde. Un aviso con fondo (`soft`,
 * `surface`, `solid`) es una superficie: su contenido (un `<UIButton color="auto">`, un enlace) toma sus colores;
 * `outline` toma los de la superficie en la que está. Al cerrarlo desaparece sin guardar nada: si no debe volver a
 * salir, recuérdalo en la app con el evento `dismiss`. El cierre necesita JavaScript.
 *
 * **Accesibilidad.** Pinta una `<section>` con `role="alert"` si el color es `danger` y `role="note"` en los demás
 * casos; `role` lo cambia. El título es un párrafo, no un encabezado, y el icono queda oculto a los lectores de
 * pantalla. Si el foco estaba dentro al cerrarlo, pasa a lo siguiente de la página que alcance el tabulador.
 *
 * @since 1.12.0 `variant` y `color` sustituyen a `tone`.
 * @example `<UIAlert color="warning" title="Sin conexión" description="Vuelve a intentarlo." />`
 */
export type UIAlertProps = Omit<ElementAttributes<'section'>, 'title' | 'role' | 'class'> &
	UIParts<'base' | 'container' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'dismiss'> & {
		/** Tratamiento visual: `soft`, `surface`, `outline` o `solid`; `"soft"` por defecto. */
		variant?: UIMessageVariant
		/**
		 * Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la
		 * superficie en la que está; `"neutral"` por defecto.
		 */
		color?: UIMessageColor
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): el aviso es un
		 * sólido de ese color, con el texto que más contraste le da. Gana a `variant` y `color`, que no pintan el
		 * fondo. Va en `--ui-surface-source`: el aviso se pinta como `variant="solid"` con el tono `ui-tone-custom`.
		 *
		 * @since 1.15.0
		 * @example `<UIAlert surface="#7c3aed" title="Novedad" />`
		 */
		surface?: string
		/**
		 * Disposición: `box`, una caja con borde y esquinas redondeadas, o `banner`, una franja de lado a lado con sólo el
		 * borde inferior, cuyo contenido (icono, texto y cierre) va en un contenedor del ancho de la página (`ui.container`);
		 * `"box"` por defecto.
		 *
		 * @since 2.2.0
		 * @example `<UIAlert layout="banner" color="info" title="Servidor de pruebas" />`
		 */
		layout?: 'banner' | 'box'
		/** Título visible, sobre la descripción. */
		title?: string
		/** Contenido breve del aviso. */
		description?: string
		/**
		 * Icono decorativo delante del texto, como snippet, sin depender de una biblioteca; si además hay un snippet
		 * `icon`, gana el snippet.
		 */
		icon?: Snippet<[]>
		/** Permite cerrar el aviso y emite `dismiss`. */
		dismiss?: boolean
		/** Nombre accesible del cierre; usa los mensajes de UI por defecto. */
		closeLabel?: string
		/** Semántica; el color `danger` usa alert y los demás note por defecto. `none`, dentro de una región viva que ya existía. */
		role?: 'alert' | 'status' | 'note' | 'none'
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
