import type { TrustedHtml } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/**
 * Veredicto de un `<UICodeBlock>`: la forma correcta o el error que corrige.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const verdict: UICodeBlockVerdict = 'good'
 * ```
 */
export type UICodeBlockVerdict = 'bad' | 'good'

/**
 * Bloque de código o de salida de texto con título, lenguaje, veredicto y botón de copiar. Para un nombre o un valor
 * dentro de una frase, `UICode`.
 *
 * No resalta: `html` recibe un `<pre>` ya resaltado (Shiki, por ejemplo) y el snippet `default`, marcado propio. Si hay
 * varios, gana `html`, después el snippet y por último `code`, que es siempre lo que se copia; sin él se copia el texto
 * del primer `<pre>`. El botón de copiar aparece al hidratar, en una cabecera cuya altura no cambia. `mode="log"` es
 * una salida de texto, con las líneas partidas y sin botón salvo que pidas `copy`.
 *
 * **Accesibilidad.** Es un `<figure>`. El `<pre>` que pinta desde `code` recibe el foco para desplazarlo con el
 * teclado, se nombra con `label`, `lang` o un texto de los mensajes y, con `mode="log"`, lleva `role="log"`; con `html`
 * o el snippet, el marcado es el tuyo. El resultado de copiar se anuncia.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UICodeBlock code="pnpm add @meekojs/ui" lang="sh" label="Instalación" />
 * <UICodeBlock bind:code="source" bind:html="highlighted" lang="ts" verdict="good" />
 * <UICodeBlock code="pnpm add @meekojs/ui" on:copy="() => track('copy_code')" />
 * ```
 */
export type UICodeBlockProps = UIPartProps<
	'base' | 'head' | 'verdict' | 'label' | 'lang' | 'copy' | 'code' | 'content',
	{
		/** Texto del bloque y lo que se copia. Sin él, se copia el texto pintado. */
		readonly code?: string
		/** Un `<pre>` ya resaltado, en lugar de pintar `code`. */
		readonly html?: TrustedHtml
		/** Título del bloque, en la cabecera; también nombra el `<pre>` que se pinta desde `code`. */
		readonly label?: string
		/** Nombre del lenguaje que se escribe en la cabecera; no resalta el código. */
		readonly lang?: string
		/** Veredicto del ejemplo. */
		readonly verdict?: UICodeBlockVerdict
		/** Texto del veredicto, en lugar del de los mensajes de UI. */
		readonly verdictLabel?: string
		/** Presentación; `"code"` por defecto. */
		readonly mode?: 'code' | 'log'
		/**
		 * Parte las líneas largas en lugar de desplazarlas en horizontal. Es independiente de `mode`: no cambia el
		 * rol ni el botón de copiar.
		 *
		 * @since 1.18.0
		 */
		readonly wrap?: boolean
		/** Muestra el botón de copiar; por defecto, salvo en `mode="log"`. */
		readonly copy?: boolean
		/** Texto del botón antes de copiar, en lugar del de los mensajes de UI. */
		readonly copyLabel?: string
		/** Nombre accesible del botón de copiar, si el texto visible no basta. */
		readonly copyAriaLabel?: string
		/** Texto del botón y del aviso cuando se ha copiado. */
		readonly copiedLabel?: string
		/** Texto del botón y del aviso si la copia falla. */
		readonly copyFailedLabel?: string
		/** Idioma del botón de copiar y de su aviso, si no es el del documento. */
		readonly uiLang?: string
		/** Idioma del título, si no es el del documento. */
		readonly labelLang?: string
		/** Idioma del texto de `code`, si es lenguaje natural, como un log o un Markdown. */
		readonly textLang?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
