import type { UIPartProps } from '../../../types/theme'
import type { UILocaleItem } from '../LocaleSwitcher/types'

/**
 * Un aviso flotante que ofrece al visitante la página en otro idioma, escrito en ese idioma y sin mover la página. Para
 * cambiar de idioma a voluntad, `<UILocaleSwitcher>`.
 *
 * La aplicación decide cuándo pintarlo (mejor tras montar, para no desajustar la hidratación) y atiende `stay`: el
 * aviso no recuerda la elección ni se oculta solo. Si no hay en `items` un idioma que ofrecer, no pinta nada.
 *
 * **Accesibilidad.** Es un `<aside>` llamado `label` cuyo mensaje es un `role="status"`. Lleva el `lang` del idioma
 * ofrecido cuando sus textos están en él.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UILocaleSuggestion if:when="suggestion.value" bind:items="items" bind:suggested="suggestion.value" on:stay="stay" />
 * ```
 */
export type UILocaleSuggestionProps = UIPartProps<
	'base' | 'icon' | 'message' | 'actions' | 'go' | 'stay',
	{
		/** Los idiomas, cada uno con su `code`, su `label` y el destino de esta página; `current` marca el actual. */
		readonly items: readonly UILocaleItem[]
		/** Código del idioma que se ofrece; por defecto, el primero que no es el actual. */
		readonly suggested?: string
		/** Nombre accesible del aviso; por defecto, el texto del idioma ofrecido en los mensajes de UI. */
		readonly label?: string
		/** La frase del aviso, en el idioma ofrecido; por defecto, la de los mensajes de UI. */
		readonly message?: string
		/** Texto del enlace que lleva a la página en el idioma ofrecido; por defecto, el de los mensajes de UI. */
		readonly goLabel?: string
		/** Texto del botón para seguir en el idioma actual; por defecto, el de los mensajes de UI. */
		readonly stayLabel?: string
		/**
		 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): el aviso es un
		 * sólido de ese color, con el texto que más contraste le da, y lo que lleva dentro toma colores derivados de
		 * él, en lugar de los de la superficie elevada. Va en `--ui-surface-source`, con la clase `ui-surface`.
		 *
		 * @since 1.15.0
		 * @example `<UILocaleSuggestion surface="#7c3aed" … />`
		 */
		readonly surface?: string
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		readonly class?: string
	}
>
