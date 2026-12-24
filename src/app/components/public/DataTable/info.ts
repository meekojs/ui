import type { ComponentInfo } from '../../info'
import type { UIDataTableProps } from './types'

export default {
	group: 'data',
	summary: 'Sort, filter, select, page and hide columns',
	/**
	 * `UIDataTable`: `class` llega al elemento raíz, como la prop de la instancia.
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIDataTableProps<object>>
