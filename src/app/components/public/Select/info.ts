import type { ComponentInfo } from '../../info'
import type { UISelectProps } from './types'

export default {
	group: 'forms',
	summary: 'Custom listbox that fills its container; options are not in the DOM until first opened',
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UISelectProps<unknown>>
