import type { ComponentInfo } from '../../info'
import type { UIQuestionnaireProps } from './types'

export default {
	group: 'forms',
	summary: 'Multi-step form, native without JS',
	/**
	 * `UIQuestionnaire`: `class` llega al `<form>`, y `ui` a sus slots (`base`, `progress`, `status`, `bar`, `question`,
	 * `title`, `optional`, `description`, `options`, `error`, `actions`, `end`, `summary`, `summaryList`, `summaryItem`,
	 * `summaryTerm` y `summaryAnswer`).
	 *
	 * @since 1.15.0
	 */
	defaults: [],
} satisfies ComponentInfo<UIQuestionnaireProps>
