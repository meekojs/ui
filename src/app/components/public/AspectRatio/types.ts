import type { UIRadius } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

/** Radio de la caja de un `UIAspectRatio`, de `none` a `full`. */
export type UIAspectRatioRadius = UIRadius

/**
 * Snippets de `<UIAspectRatio>`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIAspectRatio><img src="/foto.webp" alt="Una foto" /></UIAspectRatio>
 * ```
 */
export interface AspectRatioSnippets {
	/** El contenido de la caja: una imagen, un vídeo o un iframe que la llena. */
	default?: []
}

/**
 * Caja cuyo alto sigue a su ancho en la proporción que indiques, para que una imagen, un vídeo o un iframe ocupen su
 * sitio antes de cargar y la página no salte.
 *
 * Usa el `aspect-ratio` de CSS, así que funciona igual sin JavaScript. Lo que lleva dentro llena la caja con
 * `object-fit: cover`: una imagen con otra proporción se recorta.
 *
 * **Accesibilidad.** Es un `<div>` sin papel ni nombre: el texto alternativo de la imagen o el `title` del iframe los
 * pone el contenido.
 *
 * @since 1.15.0
 * @example `<UIAspectRatio ratio="16/9"><img src="/foto.webp" alt="Una foto" /></UIAspectRatio>`
 */
export type UIAspectRatioProps = UIPartProps<
	'base',
	{
		/** Proporción ancho/alto, como número (`1.5`) o como fracción (`"16/9"`); `"16/9"` por defecto. */
		ratio?: number | `${number}/${number}`
		/** Radio de la caja, de `none` a `full`; `"none"` por defecto. */
		radius?: UIAspectRatioRadius
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
