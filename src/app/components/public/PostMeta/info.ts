import type { ComponentInfo } from '../../info'
import type { UIPostMetaProps } from './types'

export default {
	group: 'structure',
	summary: 'Line with the author, date and reading time of a blog entry',
	/** `UIPostMeta`, desde `2.0`. */
	defaults: [],
} satisfies ComponentInfo<UIPostMetaProps>
