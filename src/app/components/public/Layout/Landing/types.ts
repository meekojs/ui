import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../../types/theme'

/**
 * Snippets de `<UILayoutLanding>`.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UILayoutLanding>
 * 	<MeekoOutlet />
 * 	<snippet name="action"><UILink href="#comprar">Comprar</UILink></snippet>
 * </UILayoutLanding>
 * ```
 */
export interface UILayoutLandingSnippets {
	/** El contenido a sangre: la `<UIPage>` de la página. */
	default: []
	/** La acción de la página (comprar, reservar), en una barra siempre a mano al pie de la ventana. */
	action?: []
	/** El pie: lo legal, el contacto. */
	footer?: []
}

/**
 * El armazón de una página de venta o de publicidad, a todo el ancho. No tiene cabecera ni navegación, para que nada
 * aparte de la única acción; para una web con barra de navegación, también sobre un hero, `<UILayoutDefault>`.
 *
 * El contenido es la `<UIPage>` de la página y va a sangre: cada `<UISection>` decide su ancho. El snippet `action`
 * queda al pie de la ventana y, al final de la página, descansa sobre el pie. Los demás atributos, como `lang` y `dir`,
 * llegan a la raíz.
 *
 * **Accesibilidad.** Lleva un enlace para saltar al contenido y el único `<main>` lo pinta `<UIPage>`. El `footer` es
 * un `<div>`: el landmark lo pone lo que lleva dentro, como `<UIFooter>`.
 *
 * @since 1.16.0
 * @since 2.0.0 sin zona `header`, `sticky` ni `overlay`, que son de `<UILayoutDefault>`.
 * @example
 * ```html
 * <UILayoutLanding>
 * 	<UIPage><UISection padding="xl">…</UISection></UIPage>
 * 	<snippet name="action"><UILink href="#comprar">Comprar por 29 €</UILink></snippet>
 * 	<snippet name="footer"><UIFooter bind:items="legal" /></snippet>
 * </UILayoutLanding>
 * ```
 */
export type UILayoutLandingProps = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'skip' | 'main' | 'action' | 'footer',
		{
			/** `id` de la `<UIPage>` de cada página, destino del enlace para saltar; `"contenido"` por defecto. */
			readonly mainId?: string
			/** Texto del enlace para saltar al contenido; por defecto, el de `ui.messages` en el idioma del documento. */
			readonly skipLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			readonly class?: string
		}
	>
