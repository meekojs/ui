import type { ComponentInfo } from '../../../info'
import type { UIBlogPostsProps } from './types'

export default {
	group: 'structure',
	summary: 'List of blog entries in rows or cards, with date, author, tags, empty state',
	/** `UIBlogPosts`, desde `2.0`: `layout` (`list` o `grid`) es su valor de base. */
	defaults: ['layout'],
} satisfies ComponentInfo<UIBlogPostsProps>
