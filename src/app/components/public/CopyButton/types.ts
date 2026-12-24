import type { UIForwardedAttributes } from '../../../types/action'
import type { UIPartProps } from '../../../types/theme'
import type { UIIconButtonAppearance } from '../IconButton/types'
import type { PopoverPlacement } from '../Popover/types'

/**
 * `<UICopyButton>` copia `value` al portapapeles y enseña el resultado en el propio botón: una clave, una orden o un
 * enlace para compartir. Un bloque de código con `<UICodeBlock>` ya trae el suyo.
 *
 * Con texto es como `<UIButton>` (`surface` y `neutral` por defecto) y con `iconOnly`, como `<UIIconButton>` (`ghost`),
 * con tooltip. Tras pulsarlo muestra «Copiado» o «No se pudo copiar», o una marca en el icono, durante 1,6 segundos.
 * Sin JavaScript no puede copiar: espera oculto, sin mover lo de alrededor, hasta que el navegador lo hidrata, y sigue
 * oculto si ese navegador no puede copiar. Los textos salen de los mensajes `copyButton.*` si no los das.
 *
 * El color del resultado se cambia con `--ui-copy-button-copied-color` y `--ui-copy-button-failed-color`.
 *
 * **Accesibilidad.** Es un `<button>`: se activa con `Enter` o `Espacio` y el foco no se mueve. El resultado se anuncia
 * en una región `role="status"`. Con `iconOnly`, `label` es su nombre: di qué se copia si hay varios en la pantalla.
 *
 * @since 1.10.0
 * @example
 * ```html
 * <UICopyButton value="pnpm add @meekojs/ui" />
 * <UICopyButton bind:value="token.value" iconOnly label="Copiar el token" on:copy="() => track('token')" />
 * ```
 */
export type UICopyButtonProps = Omit<UIForwardedAttributes, 'aria-label' | 'title'> &
	Omit<UIIconButtonAppearance, 'variant'> & {
		/** Tratamiento visual, como el de `<UIIconButton>`; `"surface"` por defecto, `"ghost"` con `iconOnly`. Sin `solid` con `iconOnly`. */
		readonly variant?: UIIconButtonAppearance['variant']
	} & UIPartProps<
		'base' | 'status',
		{
			/** El texto que se copia. */
			readonly value: string
			/** Texto del botón y, con `iconOnly`, su nombre accesible y su tooltip; por defecto, `copyButton.copy`. */
			readonly label?: string
			/** Texto y aviso tras copiar; por defecto, `copyButton.copied`. */
			readonly copiedLabel?: string
			/** Texto y aviso si la copia falla; por defecto, `copyButton.failed`. */
			readonly failedLabel?: string
			/** Sólo icono, con el aspecto de `<UIIconButton>`. */
			readonly iconOnly?: boolean
			/** Con `iconOnly` y `false`, sin tooltip. `true` por defecto. */
			readonly tooltip?: boolean
			/** Con `iconOnly`, dónde se abre el tooltip; `"top"` por defecto. */
			readonly placement?: PopoverPlacement
			/** Desactiva el botón nativo. */
			readonly disabled?: boolean
			/** Clases adicionales del botón; equivale a `ui.base`. */
			readonly class?: string
		}
	>
