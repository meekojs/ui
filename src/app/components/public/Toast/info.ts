import type { ComponentInfo } from '../../info'
import type { UIToastProps } from './types'

export default {
	group: 'feedback',
	summary: 'Notice, via `useToast().add({ text, color, duration })`',
	/** Sólo `ui`: un `UIToast` no recibe `class`. También se aplica a los avisos de `useToast()`. */
	defaults: [],
} satisfies ComponentInfo<UIToastProps>
