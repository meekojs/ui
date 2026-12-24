import type { ComponentInfo } from '../../info'
import type { UIPageProps } from './types'

export default {
	group: 'structure',
	summary: 'Root of each page in `app/pages`: the only `<main>`, target of the skip link of the layouts',
	defaults: [],
} satisfies ComponentInfo<UIPageProps>
