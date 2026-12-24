import type { ComponentInfo } from '../../info'
import type { UIThemeToggleProps } from './types'

export default {
	group: 'actions',
	summary: 'Light/dark/system switch (needs `theme: true`)',
	/**
	 * `UIThemeToggle`: `class` llega al `<form>`, `ui` a sus slots, y `variant`, `color`, `size` y `radius` son sus
	 * valores de base, desde 2.1.0.
	 */
	defaults: ['variant', 'color', 'size', 'radius'],
} satisfies ComponentInfo<UIThemeToggleProps>
