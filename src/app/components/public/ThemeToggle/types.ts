import type { ThemeChoice, ThemeToggleMessages } from '@meekojs/meeko/framework'

import type { UIColor, UIRadius, UISize } from '../../../lib/theme/look'
import type { UIParts } from '../../../types/theme'

/** Los textos accesibles de `<UIThemeToggle>`: los del núcleo y el de una página que fija su tema. */
export interface UIThemeToggleMessages extends ThemeToggleMessages {
	/**
	 * `aria-label` del botón y del grupo, desactivados en una página que fija su tema con `definePage({ theme })`.
	 * Por defecto, «Tema fijado por esta página».
	 */
	readonly pinned?: string
}

/**
 * El selector de tema claro u oscuro: un botón que pasa al tema siguiente (`mode="cycle"`) o un grupo de radios con
 * todas las elecciones (`mode="select"`). Necesita `theme` en `meeko.config.ts`.
 *
 * Funciona sin JavaScript: es un formulario a `POST /_meeko/theme`; hidratado, cambia al momento, sin navegar.
 * `variant`, `color`, `size` y `radius` son los de `<UIIconButton>`; sin ellos tiene el aspecto de un control de
 * formulario. Un snippet con el nombre de una elección cambia lo que pinta.
 *
 * En una página que fija su tema con `definePage({ theme })` (núcleo 2.11 o posterior) sale desactivado, porque cambiar
 * la elección no cambiaría lo que se ve.
 *
 * **Accesibilidad.** El botón se llama con el tema actual y el siguiente. El grupo es un `radiogroup` en el que las
 * flechas, `Inicio` y `Fin` mueven el foco y eligen; una elección que sólo pinta un icono lleva su nombre en
 * `aria-label`.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UIThemeToggle mode="select" bind:labels="{ light: 'Light', dark: 'Dark', system: 'System' }" />
 * <UIThemeToggle icons variant="ghost" size="sm" />
 * ```
 */
export interface UIThemeToggleProps extends UIParts<'base' | 'button' | 'group' | 'icon'> {
	/** `"cycle"` (por defecto), un botón que pasa al tema siguiente; `"select"`, un grupo de radios. */
	readonly mode?: 'cycle' | 'select'
	/**
	 * Tratamiento visual: `control`, el de un control de formulario, o uno de `<UIIconButton>`: `solid`, `soft`,
	 * `surface`, `outline`, `subtle` o `ghost`; `"control"` por defecto. Con `mode="select"` pinta el grupo, y
	 * `solid`, la elección marcada.
	 *
	 * @since 2.1.0
	 */
	readonly variant?: 'control' | 'solid' | 'soft' | 'surface' | 'outline' | 'subtle' | 'ghost'
	/**
	 * Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la
	 * superficie en la que está; `"neutral"` por defecto.
	 *
	 * @since 2.1.0
	 */
	readonly color?: UIColor
	/**
	 * Tamaño del control, de `xs` a `xl`; `"md"` por defecto.
	 *
	 * @since 2.1.0
	 */
	readonly size?: UISize
	/**
	 * Radio del contorno, de `none` a `full`; `"md"` por defecto.
	 *
	 * @since 2.1.0
	 */
	readonly radius?: UIRadius
	/**
	 * Qué pinta el botón de `mode="cycle"`: el tema `"current"` (por defecto) o el `"next"`, al que pasa al pulsarlo (un sol
	 * en el tema oscuro). El nombre accesible dice siempre los dos, el actual y el siguiente. `mode="select"` pinta todas las elecciones y lo ignora.
	 *
	 * @since 2.2.0
	 * @example
	 * ```html
	 * <UIThemeToggle icons shows="next" />
	 * ```
	 */
	readonly shows?: 'current' | 'next'
	/** Elecciones y su orden; por defecto, los temas de la configuración y `"system"` si está activo. */
	readonly themes?: readonly ThemeChoice[]
	/** Nombres de cada elección; por defecto, los de `themeToggle.labels` en `ui.messages` y el nombre de los demás temas. */
	readonly labels?: Partial<Record<ThemeChoice, string>>
	/** Textos accesibles del botón y del grupo; ganan sobre los de `themeToggle` en `ui.messages`. */
	readonly messages?: UIThemeToggleMessages
	/**
	 * Pinta un icono de `light`, `dark` y `system` en lugar de su nombre, que sigue en el `aria-label`. Con
	 * `mode="select"`, desde 2.1.0. Un snippet con el nombre de la elección gana sobre el icono, y otro tema muestra su nombre.
	 *
	 * @since 1.8.0
	 * @example
	 * ```html
	 * <UIThemeToggle icons />
	 * ```
	 */
	readonly icons?: boolean
	/** Clases del elemento raíz, el `<form>`. */
	readonly class?: string
	/** `id` del elemento raíz, el `<form>`. */
	readonly id?: string
}
