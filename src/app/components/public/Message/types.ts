import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/** Lado del autor de un mensaje: `start` (otra persona) o `end` (el propio mensaje). */
export type UIMessageAlign = 'start' | 'end'

/** Formato de la hora de un mensaje: `time`, `date`, `datetime` o `relative`. */
export type UIMessageTimeFormat = 'time' | 'date' | 'datetime' | 'relative'

/** Estado de entrega de un mensaje propio: `sending`, `sent`, `delivered`, `read` o `failed`. */
export type UIMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed'

/**
 * Snippets de `<UIMessage>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIMessage author="Ana" time="2026-12-04T14:03:00Z">
 * 	<UIBubble>Hola</UIBubble>
 * 	<snippet name="actions"><UICopyButton iconOnly value="Hola" /></snippet>
 * </UIMessage>
 * ```
 */
export interface MessageSnippets {
	/** El contenido: normalmente una o varias `<UIBubble>` (o un `<UIBubbleGroup>`). */
	default?: []
	/** El avatar, en lugar del `<UIAvatar>` de `author` y `avatar`. */
	avatar?: []
	/** Más contenido en la cabecera, tras el nombre y la hora: una insignia, un rol. */
	header?: []
	/** Contenido libre en el pie, tras el estado. */
	footer?: []
	/** Las acciones del pie (`<UICopyButton iconOnly>`, `<UIIconButton>`): aparecen al señalar o enfocar el mensaje y, en una pantalla táctil, siempre. */
	actions?: []
}

/**
 * El diseño de un mensaje de una conversación: un avatar, una cabecera con el nombre y la hora, el contenido
 * (normalmente una o varias `<UIBubble>`) y un pie con el estado de entrega y las acciones. `align` lo pone en el lado
 * de su autor. No pinta superficie: eso lo hace la burbuja. Para la lista entera usa `<UIMessageScroller>`.
 *
 * La hora es un `<time datetime>` escrito con `Intl` en el idioma del documento. El servidor la escribe en UTC, o en
 * `timeZone`, y el navegador la cambia a su zona al hidratar. Con `continued` el mensaje sigue a otro del mismo autor:
 * no repite el avatar y deja la cabecera sólo para lectores de pantalla.
 *
 * **Accesibilidad.** Es un `<article>` nombrado por su autor, o por `label` si no lo hay. No añade `role="log"`: ése lo
 * pone el contenedor. Las acciones están invisibles pero alcanzables con el teclado hasta que el puntero o el foco
 * entran en el mensaje, y en una pantalla táctil se ven siempre. Los demás atributos, como `id` o `aria-posinset`,
 * llegan al `<article>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIMessage author="Ana Pérez" time="2026-12-04T14:03:00Z" status="read" align="end">
 * 	<UIBubble variant="primary" align="end">¿Nos vemos a las cinco?</UIBubble>
 * 	<snippet name="actions"><UICopyButton iconOnly value="¿Nos vemos a las cinco?" /></snippet>
 * </UIMessage>
 * ```
 */
export type UIMessageProps = Omit<ElementAttributes<'article'>, 'class'> &
	UIPartProps<
		'base' | 'avatar' | 'body' | 'header' | 'author' | 'time' | 'content' | 'footer' | 'status' | 'actions',
		{
			/** Lado del autor: `start` o `end`; `"start"` por defecto. */
			readonly align?: UIMessageAlign
			/** Nombre del autor: se ve en la cabecera, da las iniciales del avatar y nombra el artículo. */
			readonly author?: string
			/** URL de la foto del avatar; sin ella, las iniciales de `author`. */
			readonly avatar?: string
			/** Fecha y hora del mensaje, en ISO 8601 (`2026-12-04T14:03:00Z`) o un `Date`. */
			readonly time?: string | Date
			/** Cómo se escribe `time`: `time` (por defecto), `date`, `datetime` o `relative` («hace 5 minutos»; se calcula al hidratar). */
			readonly timeFormat?: UIMessageTimeFormat
			/** Zona horaria IANA con la que se escribe `time` (`Europe/Madrid`); sin ella, UTC en el servidor y la del navegador al hidratar. */
			readonly timeZone?: string
			/** Estado de entrega, para el propio mensaje: `sending`, `sent`, `delivered`, `read` o `failed`. Se escribe en el pie. */
			readonly status?: UIMessageStatus
			/** Mensaje que sigue a otro del mismo autor: sin avatar (deja su hueco) y con la cabecera sólo para los lectores de pantalla; `false` por defecto. */
			readonly continued?: boolean
			/** Nombre accesible del artículo cuando no hay `author`. */
			readonly label?: string
			/** Clases adicionales del `<article>`; equivale a `ui.base`. */
			readonly class?: string
		}
	>
