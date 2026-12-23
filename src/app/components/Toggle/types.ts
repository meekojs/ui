import type { ElementAttributes } from '@meekojs/meeko'

import type { UIColor, UIElevation, UIRadius, UISize } from '../../utils/look'

/** Tratamiento visual de un conmutador: los de un botón. */
export type UIToggleVariant = 'solid' | 'soft' | 'surface' | 'outline' | 'subtle' | 'ghost' | 'link'
/** Color de un conmutador: los de un botón, `auto` incluido. */
export type UIToggleColor = UIColor
/** Tamaño de un conmutador, de `xs` a `xl`. */
export type UIToggleSize = UISize
/** Radio del contorno de un conmutador, de `none` a `full`. */
export type UIToggleRadius = UIRadius
/** Ancho de un conmutador: `auto` o `full`. */
export type UIToggleWidth = 'auto' | 'full'
/** Sombra de un conmutador, de `none` a `2xl`. */
export type UIToggleElevation = UIElevation

/** Los atributos del `<button>` que `<UIToggle>` reenvía; el estado y el tipo son suyos. */
type UIToggleAttributes = Omit<ElementAttributes<'button'>, 'aria-label' | 'aria-pressed' | 'class' | 'disabled' | 'type'>

/**
 * Un botón que se queda pulsado o suelto, como «Negrita» o «Favorito». Para un ajuste que se enciende o se apaga,
 * `<UISwitch>`; para varios conmutadores juntos, `<UIToggleGroup>`.
 *
 * El estado es el modelo `pressed`, un booleano que empieza en `false`. Tiene el aspecto de `<UIButton>`; sin `variant`
 * ni `color` es `ghost` y `neutral`, y pulsado toma el acento de su superficie. Antes de hidratar ya pinta su estado,
 * pero sin JavaScript no puede cambiar.
 *
 * **Accesibilidad.** Es un `<button type="button">` con `aria-pressed`: se pulsa con `Espacio` o `Intro`. Con
 * `iconOnly` necesita `label`. El nombre no debe cambiar al pulsarlo: el estado ya se anuncia.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIToggle model:pressed="bold">Negrita</UIToggle>
 * <UIToggle model:pressed="starred" variant="outline" iconOnly label="Favorito" on:change="save">
 *   <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l1.8 3.7 4.2.6-3 2.9.7 4.2L8 11.4l-3.7 2 .7-4.2-3-2.9 4.2-.6z" /></svg>
 * </UIToggle>
 * ```
 */
export type UIToggleProps = UIToggleAttributes & {
	/** Tratamiento visual: `solid`, `soft`, `surface`, `outline`, `subtle`, `ghost` o `link`; `"ghost"` por defecto. */
	variant?: UIToggleVariant
	/**
	 * Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de la
	 * superficie en la que está; `"neutral"` por defecto. Pulsado, un conmutador neutro toma el acento de su
	 * superficie.
	 */
	color?: UIToggleColor
	/** Tamaño del control, de `xs` a `xl`; `"md"` por defecto. */
	size?: UIToggleSize
	/** Radio del contorno, de `none` a `full`; `"md"` por defecto. */
	radius?: UIToggleRadius
	/** Ancho: `auto` (el de su contenido) o `full` (el de su contenedor). */
	width?: UIToggleWidth
	/** Sombra, de `none` a `2xl`. */
	elevation?: UIToggleElevation
	/** Desactiva el botón: no recibe foco ni clics y no cambia. */
	disabled?: boolean
	/** Clases adicionales del botón, ganan a las del componente. */
	class?: string
	/** Contenido sólo de icono: un cuadrado del alto de su tamaño, que requiere un nombre accesible (`label`); `false` por defecto. */
	iconOnly?: boolean
	/**
	 * Nombre accesible del botón (`aria-label`), obligatorio con `iconOnly`; sin él, lo nombra su texto.
	 *
	 * @since 2.0.0
	 */
	label?: string
	/**
	 * Nombre anterior de `label`; `label` gana.
	 *
	 * @deprecated Usa `label`; `ariaLabel` desaparece en la 3.0.
	 */
	ariaLabel?: string
} & ({ iconOnly?: false } | { iconOnly: true; label: string } | { iconOnly: true; ariaLabel: string })
