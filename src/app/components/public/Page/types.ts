import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/**
 * Etiqueta de `<UIPage>`: `main`, el landmark único del documento, o `div`, para una página que se muestra dentro de
 * otra (una demostración, una vista previa).
 */
export type UIPageTag = 'main' | 'div'

/**
 * La raíz de cada página de `app/pages`: pinta el `<main>` del documento. No fija ancho ni márgenes; los ponen
 * `<UIContainer>` o `<UISection>` dentro.
 *
 * Su `id` es el destino del enlace para saltar al contenido que pintan los `UILayout*`. Con `fill` ocupa la altura que
 * deja el layout. Los demás atributos, como `lang`, llegan al elemento.
 *
 * **Accesibilidad.** Debe haber un solo `<main>` por documento: en una página que se muestra dentro de otra usa
 * `as="div"`. Puede recibir el foco (`tabindex="-1"`) para que el salto funcione.
 *
 * @since 2.0.0
 * @example
 * ```html
 * <UIPage>
 * 	<UIContainer>
 * 		<UIPageHeader title="Pedidos" />
 * 	</UIContainer>
 * </UIPage>
 * ```
 */
export type UIPageProps = Omit<ElementAttributes<'main'>, 'class' | 'id'> &
	UIPartProps<
		'base',
		{
			/** Etiqueta: `main`, o `div` si la página se muestra dentro de otra que ya tiene su `<main>`; `"main"` por defecto. */
			readonly as?: UIPageTag
			/** `id` del elemento, el destino del enlace para saltar: el mismo que el `mainId` del layout; `"contenido"` por defecto. */
			readonly id?: string
			/** Ocupa la altura que deja el layout y reparte su contenido en columna, para un chat o una tabla a toda la altura; `false` por defecto. */
			readonly fill?: boolean
			/** Clases adicionales del elemento; equivale a `ui.base`. */
			readonly class?: string
		}
	>
