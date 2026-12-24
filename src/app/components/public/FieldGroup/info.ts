import type { ComponentInfo } from '../../info'
import type { UIFieldGroupProps } from './types'

export default {
	group: 'forms',
	summary: 'Group of `UIField`s, a `<fieldset>` when it has `legend` or `disabled`',
	/**
	 * `UIFieldGroup`: `class` llega al elemento raíz, `ui` a sus slots (`base`, `legend`, `description`, `items` y
	 * `footer`) y `gap` es su valor de base.
	 *
	 * @since 1.18.0
	 */
	defaults: ['gap'],
} satisfies ComponentInfo<UIFieldGroupProps>
