import type { ComponentInfo } from '../../info'
import type { UIBarListProps } from './types'

export default {
	group: 'data',
	summary: 'Total shared out in rows: label, value as text and a bar proportional to the largest',
	/**
	 * `UIBarList`: `class` llega a la lista, y `color`, `size` y `variant` son los valores de base de sus barras; `ui` añade clases a `base`, `item`, `label`, `link`, `value`, `note`, `bar` e `indicator`.
	 *
	 * @since 2.4.0
	 */
	defaults: ['color', 'size', 'variant'],
} satisfies ComponentInfo<UIBarListProps>
