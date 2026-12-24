import type { ComponentInfo } from '../../info'
import type { UITableProps } from './types'

export default {
	group: 'data',
	summary: 'Data table',
	/** `class` llega a la `<table>`, como la prop de la instancia; el contenedor es `ui.base`. */
	defaults: ['density'],
} satisfies ComponentInfo<UITableProps<object>>
