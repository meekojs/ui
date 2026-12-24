import type { ComponentInfo } from '../../info'
import type { UILinkProps } from './types'

export default {
	group: 'actions',
	summary: 'Link; needs `to` or `href`',
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UILinkProps>
