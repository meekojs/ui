import type { ComponentInfo } from '../../info'
import type { UIFieldProps } from './types'

export default {
	group: 'forms',
	summary: 'Label, help and error around a control; passes `id`/`describedBy` to its default snippet',
	defaults: ['width'],
} satisfies ComponentInfo<UIFieldProps>
