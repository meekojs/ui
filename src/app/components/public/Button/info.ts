import type { ComponentInfo } from '../../info'
import type { UIButtonProps } from './types'

export default {
	group: 'actions',
	summary: 'Button; renders `<MeekoLink>` with `to`, `<a>` with `href`, else `<button>`',
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIButtonProps>
