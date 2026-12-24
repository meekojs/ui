import type { ElementAttributes } from '@meekojs/meeko'

import type { UIColor, UIElevation, UIRadius } from '../../../lib/theme/look'
import type { UICardActionsWrap } from '../../../types/config'
import type { UIDensity } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'

/** Tratamiento visual de una card. */
export type UICardVariant = 'surface' | 'outline' | 'soft' | 'subtle' | 'solid' | 'glass' | 'plain'

/** Color de una card: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`. */
export type UICardColor = UIColor

/** Radio del contorno de una card, de `none` a `full`. */
export type UICardRadius = UIRadius

/** Sombra de una card, de `none` a `2xl`. */
export type UICardElevation = UIElevation

/** Espacio entre el contenido de una card y su borde. */
export type UICardPadding = 'none' | 'sm' | 'md' | 'lg'

/**
 * Caja para un bloque de contenido con cabecera, cuerpo y pie: un resumen, un plan, un apartado de un panel. Si toda la
 * caja es un enlace, `UILinkCard`; para una sección de página sin caja, `UISection`.
 *
 * La cabecera sólo se pinta si hay `title`, `description` o los snippets `header` o `actions`; `header` sustituye al
 * título y a la descripción. Una `<UITable>` sola en el cuerpo llega hasta el borde. Sin `variant`, `color` ni `radius`
 * se usan los de `ui.defaults.card` y, después, `surface`, `neutral` y `lg`.
 *
 * Una card que pinta un fondo (`solid`, `soft`, `subtle`, `surface`) es una superficie: su contenido (un
 * `<UIButton color="auto">`, un campo, un enlace) toma sus colores; `outline`, `glass` y `plain` toman los de la
 * superficie en la que está. Una clase o una regla de la app gana al aspecto de la librería. Los demás atributos, como
 * `id` o `aria-label`, llegan a la raíz.
 *
 * **Accesibilidad.** Es una `<section>` que su `title` nombra con `aria-labelledby`. El título es un `<h2>` salvo que
 * cambies `headingLevel`. Con el snippet `header`, el nombre lo pones tú.
 *
 * @example `<UICard title="Resumen" variant="soft" color="primary" density="compact" padding="sm">Contenido</UICard>`
 */
export type UICardProps = Omit<ElementAttributes<'section'>, 'class' | 'title'> &
	UIPartProps<
		'base' | 'header' | 'title' | 'description' | 'actions' | 'body' | 'footer',
		{
			/** Título visible de la card, en un encabezado que además la nombra. */
			title?: string
			/**
			 * Nivel del encabezado del título, de `2` a `6`; `2` por defecto. Elige el que sigue al de la sección donde
			 * está la card: una card dentro de un `<h2>` lleva `3`. La card sigue nombrada por su título con
			 * `aria-labelledby`.
			 *
			 * @since 1.16.0
			 * @example `<UICard title="Resumen" bind:headingLevel="3">Contenido</UICard>`
			 */
			headingLevel?: 2 | 3 | 4 | 5 | 6
			/** `id` del título, que también recibe `tabindex="-1"`: sirve para llevarle el foco desde código. */
			headingId?: string
			/** Texto secundario debajo del título. */
			description?: string
			/**
			 * Tratamiento visual: `surface`, `outline`, `soft`, `subtle`, `solid`, `glass` o `plain`; `"surface"`
			 * por defecto. `plain` no pinta fondo, borde ni color.
			 */
			variant?: UICardVariant
			/**
			 * Color: `primary`, `secondary`, `neutral`, `success`, `info`, `warning`, `danger` o `auto`, el acento de
			 * la superficie en la que está; `"neutral"` por defecto.
			 */
			color?: UICardColor
			/**
			 * Superficie de un color cualquiera (un color CSS: `#7c3aed`, `oklch(…)`, `var(--marca)`): la card
			 * es un sólido de ese color, con el texto que más contraste le da, y su contenido toma colores
			 * derivados de él. Gana a `variant` y `color`, que no pintan el fondo. Va en
			 * `--ui-surface-source`: la card se pinta como `variant="solid"` con el tono `ui-tone-custom`. En un
			 * contenedor propio, la clase `ui-surface` con la misma variable.
			 *
			 * @since 1.15.0
			 * @example `<UICard title="Plan Pro" surface="#7c3aed"><UIButton color="auto">Elegir</UIButton></UICard>`
			 */
			surface?: string
			/** Radio del contorno, de `none` a `full`; `"lg"` por defecto. */
			radius?: UICardRadius
			/** Sombra, de `none` a `2xl`; sin ella, ninguna. */
			elevation?: UICardElevation
			/** Espacio predeterminado entre el contenido y el borde. */
			density?: UIDensity
			/** Padding explícito; gana sobre density. `"md"` por defecto. */
			padding?: UICardPadding
			/**
			 * Dónde van las acciones del snippet `actions` respecto al título: `inline` (por defecto) a su lado, `below`
			 * siempre debajo y `auto` debajo cuando la cabecera mide menos de 24rem. Es CSS puro, con una container query
			 * sobre la cabecera, así que no salta al hidratar, y el orden del DOM no cambia: título, descripción y
			 * acciones. Con `auto` la cabecera no aporta ancho intrínseco a la card. Admite
			 * `ui.defaults.card.actionsWrap`.
			 *
			 * @since 1.10.0
			 * @example
			 * ```meeko
			 * <UICard title="Pedidos" actionsWrap="auto">
			 * 	<snippet name="actions"><UIButton>Exportar</UIButton></snippet>
			 * 	Contenido
			 * </UICard>
			 * ```
			 */
			actionsWrap?: UICardActionsWrap
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
