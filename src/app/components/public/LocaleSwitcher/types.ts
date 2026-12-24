import type { UILinkTarget } from '../../../types/navigation'
import type { UIParts } from '../../../types/theme'

/**
 * Un idioma de `<UILocaleSwitcher>` y `<UILocaleSuggestion>`. Es sólo presentación: la aplicación
 * calcula `href` (o `to`) y guarda la elección.
 *
 * @since 1.8.0
 * @example
 * ```ts
 * const items: UILocaleItem[] = [
 * 	{ code: 'es', label: 'Español', href: '/guia', current: true },
 * 	{ code: 'en', label: 'English', href: '/en/guide' },
 * ]
 * ```
 */
export type UILocaleItem = UILinkTarget & {
	/** Código del idioma: va en `hreflang` y `lang`, y es el texto visible del selector. */
	readonly code: string
	/** Nombre del idioma, en ese idioma. */
	readonly label: string
	/** Es el idioma de la página. */
	readonly current?: boolean
}

/**
 * Selector de idioma: enlaces a esta página en cada idioma, en una barra compacta. Para proponer al visitante el idioma
 * de su navegador, `UILocaleSuggestion`.
 *
 * No enruta ni guarda cookie: la aplicación calcula el `href` o `to` de cada idioma. Son enlaces reales, así que
 * funcionan sin JavaScript y los buscadores los siguen. Con menos de dos idiomas no pinta nada.
 *
 * **Accesibilidad.** Es un `<nav>` llamado `label` o, sin él, el de los mensajes de UI. Se ve el código en mayúsculas y
 * se lee el nombre del idioma; cada enlace lleva `hreflang` y `lang`, y el actual, `aria-current="page"`.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UILocaleSwitcher bind:items="i18n.pageLocales().map(toItem)" />
 * ```
 */
export type UILocaleSwitcherProps = UIParts<'base' | 'link'> & {
	/**
	 * Los idiomas, cada uno con su `code`, su `label` y el destino de esta página (`href` o `to`); `current` marca el de
	 * la página.
	 */
	readonly items: readonly UILocaleItem[]
	/** Nombre accesible de la navegación (`aria-label`), en lugar del de los mensajes de UI. */
	readonly label?: string
	/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
	readonly class?: string
}
