import type { ComponentInfo } from '../../../info'
import type { UIBlogArticleProps } from './types'

export default {
	group: 'structure',
	summary: 'Whole blog entry: title, author, date, cover, body, tags',
	/** `UIBlogArticle`, desde `2.0`. */
	defaults: [],
} satisfies ComponentInfo<UIBlogArticleProps>
