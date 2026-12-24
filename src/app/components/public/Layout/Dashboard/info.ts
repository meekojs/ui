import type { ComponentInfo } from '../../../info'
import type { UILayoutDashboardProps } from './types'

export default {
	group: 'structure',
	summary: 'Admin panel shell: sidebar, top bar, content',
	/** `UILayoutDashboard`, desde `1.16`; `align` (`center` o `start`), desde `2.2`. */
	defaults: ['align'],
} satisfies ComponentInfo<UILayoutDashboardProps>
