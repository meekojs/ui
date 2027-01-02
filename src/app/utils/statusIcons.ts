import type { UIStatus } from '../types/ui'

/** The icon that says how something is, beside its color. */
export const STATUS_ICONS = {
	danger: 'lucide:circle-alert',
	info: 'lucide:info',
	neutral: 'lucide:circle-dashed',
	success: 'lucide:circle-check',
	warning: 'lucide:triangle-alert',
} as const satisfies Record<UIStatus, `lucide:${string}`>
