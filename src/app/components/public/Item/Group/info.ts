import type { ComponentInfo } from '../../../info'
import type { UIItemGroupProps } from './types'

export default {
	group: 'structure',
	summary: 'List of `<UIItem as="li">`',
	/**
	 * `UIItemGroup`: `class` llega a la lista (`<ul>` u `<ol>`), y `layout` (`divided`, `card` o `spaced`) es su valor de base.
	 *
	 * @since 1.15.0
	 */
	defaults: ['layout'],
} satisfies ComponentInfo<UIItemGroupProps>
