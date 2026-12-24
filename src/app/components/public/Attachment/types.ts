import type { ElementAttributes } from '@meekojs/meeko'

import type { UILinkTargetProps } from '../../../types/action'
import type { UIPartProps } from '../../../types/theme'
import type { UILinkAnchorProps, UILinkOptionalRouteProps, UILinkRouteProps } from '../Link/types'

/** Disposición de un `UIAttachment`: una fila o una tarjeta. */
export type UIAttachmentOrientation = 'row' | 'card'
/** Tamaño de un `UIAttachment`: compacto o normal. */
export type UIAttachmentSize = 'sm' | 'md'
/** Lo que pasa con el archivo de un `UIAttachment`. */
export type UIAttachmentState = 'idle' | 'uploading' | 'processing' | 'done' | 'error'

/** Un `<UIAttachment>` sin destino: no es un enlace. */
interface UIAttachmentStaticProps {
	readonly href?: undefined
	readonly to?: undefined
	readonly params?: undefined
	readonly search?: undefined
	readonly resolve?: undefined
}

/**
 * Snippets de `<UIAttachment>`: `media` sustituye al medio (la miniatura o el icono del tipo de archivo) y `actions`
 * añade acciones propias antes de las de quitar, reintentar y descargar.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIAttachment name="informe.pdf">
 * 	<snippet name="actions"><UIIconButton label="Compartir informe.pdf" icon="globe" bind:tooltip="false" /></snippet>
 * </UIAttachment>
 * ```
 */
export interface AttachmentSnippets {
	/**
	 * El medio del adjunto, en lugar del icono del tipo de archivo, como un `<UIAvatar>` o un `<svg>`; la miniatura de
	 * `src` gana, salvo que no cargue.
	 */
	media?: []
	/** Acciones propias, antes de las que pinta el componente: botones o enlaces, por encima del enlace del adjunto. */
	actions?: []
}

/**
 * Un archivo o una imagen de un mensaje: su medio, el nombre con el tamaño y el tipo, el estado de la subida y sus
 * acciones. Para elegir archivos usa `<UIFileUpload>`, y para varios adjuntos juntos, `<UIAttachmentGroup>`.
 *
 * El medio es la miniatura de `src`; sin ella, o si no carga, el snippet `media` o el icono del tipo de archivo. El
 * nombre se corta por en medio y siempre se ve su final, la extensión. `state` cuenta qué pasa con el archivo:
 * `uploading` (con una barra, determinada si hay `progress`), `processing`, `done` o `error`. Con `href` o `to` el
 * nombre es un enlace que cubre todo el adjunto, y con `openable`, un botón que emite `open`.
 *
 * **Accesibilidad.** Las acciones quedan por encima del enlace, sin anidar un control en otro, y se nombran con el
 * archivo («Quitar informe.pdf»). Cada estado tiene texto visible, y sólo se anuncia que la subida terminó o falló, no
 * cada porcentaje.
 *
 * Se ajusta con `--ui-attachment-width`, `--ui-attachment-media-size-sm` y `-md`, `--ui-attachment-card-width-sm` y
 * `-md`, y `--ui-attachment-card-ratio`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIAttachment name="informe-final-2026.pdf" type="application/pdf" bind:bytes="482304" removable on:remove="remove" />
 * <UIAttachment name="foto.jpg" state="uploading" bind:progress="0.45" orientation="card" bind:src="preview" />
 * <UIAttachment name="datos.csv" state="error" error="El servidor no responde" removable on:retry="send" />
 * ```
 */
export type UIAttachmentProps = (UILinkAnchorProps | UILinkRouteProps | UILinkOptionalRouteProps | UIAttachmentStaticProps) &
	Omit<UILinkTargetProps, 'download'> &
	Omit<ElementAttributes<'div'>, 'class' | 'name' | 'title' | 'type'> &
	UIPartProps<
		'base' | 'media' | 'icon' | 'content' | 'name' | 'nameStart' | 'nameEnd' | 'link' | 'meta' | 'status' | 'progress' | 'actions' | 'live',
		{
			/** Nombre del archivo, con su extensión. Es el nombre accesible del adjunto y de sus acciones. */
			readonly name: string
			/** Tipo MIME (`application/pdf`, `image/png`…): elige el icono y, sin extensión en el nombre, la etiqueta del tipo. */
			readonly type?: string
			/** Tamaño del archivo en bytes; se muestra con el formato del idioma del documento (`482 kB`). */
			readonly bytes?: number
			/** URL de la miniatura: una imagen en lugar del icono. */
			readonly src?: string
			/** Texto alternativo de la miniatura; vacío por defecto, porque el nombre ya está en el adjunto. */
			readonly alt?: string
			/** Estado del archivo: `idle`, `uploading`, `processing`, `error` o `done`; `"idle"` por defecto. */
			readonly state?: UIAttachmentState
			/** Avance de la subida, de 0 a 1, en `uploading`. Sin él, la barra es indeterminada. */
			readonly progress?: number
			/** Mensaje de un fallo, en `error`; por defecto, el texto `attachment.failed` de los mensajes de UI. */
			readonly error?: string
			/** Disposición: `row`, una fila con el medio a un lado, o `card`, una tarjeta con la miniatura arriba; `"row"` por defecto. */
			readonly orientation?: UIAttachmentOrientation
			/** Tamaño: `sm` (compacto) o `md`; `"md"` por defecto. */
			readonly size?: UIAttachmentSize
			/** Elemento de la raíz: `div` o `li`; `"div"` por defecto. Dentro de un `<UIAttachmentGroup>`, `li`. */
			readonly as?: 'div' | 'li'
			/** El nombre es un botón que se extiende sobre el adjunto y emite `open`. Con `href` o `to`, el nombre es un enlace. */
			readonly openable?: boolean
			/** Añade el botón de quitar, con el nombre accesible «Quitar nombre», que emite `remove`. */
			readonly removable?: boolean
			/** En `error`, muestra el botón de reintentar, que emite `retry`; `true` por defecto. */
			readonly retryable?: boolean
			/** URL de descarga del archivo: añade un enlace de descarga (`download`), salvo mientras se sube o se procesa. */
			readonly downloadHref?: string
			/** Nombre accesible del botón de quitar; por defecto, el texto `attachment.remove`, con el nombre. */
			readonly removeLabel?: string
			/** Nombre accesible del botón de reintentar; por defecto, el texto `attachment.retry`, con el nombre. */
			readonly retryLabel?: string
			/** Nombre accesible del enlace de descarga; por defecto, el texto `attachment.download`, con el nombre. */
			readonly downloadLabel?: string
			/** Clases adicionales de la raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
