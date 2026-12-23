import type { ElementAttributes, TrustedHtml } from '@meekojs/meeko'

/**
 * Estilos de lectura para un texto largo, como Markdown ya renderizado: títulos, listas, enlaces, código, tablas,
 * avisos y anclas. Para una frase o un párrafo suelto de la interfaz, `UIText`.
 *
 * `html` recibe HTML de confianza, como el de un snapshot, y no lo sanea: nunca le pases lo que escriba un visitante
 * sin limpiar. También viste sus `.code-block`, `.callout`, `.table-wrap` y `.heading-anchor`, y un `button[data-copy]`
 * dentro de un `.code-block` copia su código al hidratar. El snippet `default` recibe marcado propio. La clase pública
 * `meeko-ui-prose` sirve en cualquier elemento.
 *
 * **Accesibilidad.** Es un `<div>`, `<article>` o `<section>` según `as`; la semántica y el orden de los encabezados
 * son los de tu contenido.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIProse as="article" bind:html="doc.html" />
 * <UIProse><h2>Instalación</h2><p>Añade el paquete.</p></UIProse>
 * ```
 */
export type UIProseProps = Omit<ElementAttributes<'div' | 'article' | 'section'>, 'class'> & {
	/** Etiqueta raíz: `div`, `article` o `section`; `"div"` por defecto. */
	readonly as?: 'div' | 'article' | 'section'
	/** HTML de confianza; sin él, se pinta el snippet `default`. */
	readonly html?: TrustedHtml
	/** Clases adicionales, tras la del componente. */
	readonly class?: string
}
