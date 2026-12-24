import type { ComponentInfo } from '../../info'
import type { UIComboboxProps } from './types'

export default {
	group: 'forms',
	summary: 'Search / multiple choice; like `UISelect` plus `filter`, `max`',
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIComboboxProps<unknown>>
