import type { UIAnchorAttributes, UIForwardedAttributes, UILinkTargetProps } from '../../../types/action'
import type { UIPartProps } from '../../../types/theme'
import type { UICardColor, UICardElevation, UICardRadius, UICardVariant } from '../Card/types'
import type { UILinkAnchorProps, UILinkOptionalRouteProps, UILinkRouteProps } from '../Link/types'

/**
 * Una card que es entera un enlace: un apartado de la documentación, un producto o un destino destacado. Si la card
 * lleva además botones o enlaces propios, usa `UICard`; para una fila de lista, `UIItem`.
 *
 * Recibe `href` o `to`, como `<UILink>`, y los dos a la vez son un error de tipos. `title` es el texto principal, no el
 * atributo HTML; los demás atributos llegan al `<a>`. Su aspecto lo dan los `variant`, `color`, `radius` y `elevation`
 * de `<UICard>`, con sus mismos valores por defecto (`surface`, `neutral` y `lg`), más los estados del puntero.
 *
 * **Accesibilidad.** Todo su texto está dentro del `<a>`, así que forma parte de su nombre: no metas controles en el
 * snippet. El título no es un encabezado. Con `target="_blank"` y sin `aria-label`, avisa de que abre otra pestaña.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UILinkCard to="/theming" title="Personalización" description="Conecta los tokens con tu marca." />
 * <UILinkCard to="/users/[id]" bind:params="{ id: user.id }" bind:title="user.name" />
 * <UILinkCard href="https://github.com/meekojs/meeko" target="_blank" title="GitHub" />
 * ```
 */
export type UILinkCardProps = (UILinkAnchorProps | UILinkRouteProps | UILinkOptionalRouteProps) &
	UILinkTargetProps &
	UIAnchorAttributes &
	Omit<UIForwardedAttributes, 'title'> &
	UIPartProps<
		'base' | 'title' | 'description' | 'content',
		{
			/** Tratamiento visual, como en `<UICard>`; `"surface"` por defecto. */
			readonly variant?: UICardVariant
			/** Color, como en `<UICard>` (también `auto`); `"neutral"` por defecto. */
			readonly color?: UICardColor
			/**
			 * Color de fondo cualquiera (un color CSS), como `surface` en `<UICard>`: la card es un sólido de ese
			 * color (`variant="solid"` con el tono `ui-tone-custom`, de `--ui-tone-source`), con el texto que más
			 * contraste le da y un tono más intenso bajo el puntero. Gana a `variant` y `color`.
			 *
			 * @since 1.15.0
			 * @example `<UILinkCard href="/pro" title="Plan Pro" surface="#7c3aed" />`
			 */
			readonly surface?: string
			/** Radio del contorno, de `none` a `full`; `"lg"` por defecto. */
			readonly radius?: UICardRadius
			/** Sombra, de `none` a `2xl`. */
			readonly elevation?: UICardElevation
			/** Texto principal de la card. */
			readonly title: string
			/** Texto de apoyo, bajo el título. */
			readonly description?: string
			/** Clases adicionales del `<a>`; equivale a `ui.base`. */
			readonly class?: string
		}
	>
