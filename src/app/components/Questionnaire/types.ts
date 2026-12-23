import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../types/theme'

/**
 * Una opción de una pregunta `single` o `multiple`: el texto basta, o un objeto con su `value` (lo que se envía) y su
 * `label` (lo que se ve; sin él, el `value`).
 *
 * @since 1.15.0
 * @example `{ value: 'pro', label: 'Plan Pro', description: 'Para equipos' }`
 */
export interface UIQuestionnaireOption {
	/** Lo que se guarda en la respuesta y se envía con el formulario. */
	readonly value: string
	/** El texto que se ve; por defecto, el `value`. */
	readonly label?: string
	/** Una línea de ayuda bajo la opción de una pregunta `multiple`. */
	readonly description?: string
	/** La opción no se puede elegir. */
	readonly disabled?: boolean
}

/**
 * Una pregunta de `<UIQuestionnaire>`: su `name` (la clave de la respuesta y el `name` del control), su `title` y su tipo.
 *
 * @since 1.15.0
 * @example
 * ```ts
 * const items: UIQuestionnaireItem[] = [
 * 	{ name: 'role', title: '¿Cuál es tu rol?', type: 'single', options: ['Diseño', 'Ingeniería'], required: true },
 * 	{ name: 'tools', title: '¿Qué herramientas usas?', type: 'multiple', options: ['Figma', 'Git', 'Linear'], skippable: true },
 * 	{ name: 'notes', title: '¿Algo más?', type: 'text', multiline: true, skippable: true },
 * ]
 * ```
 */
export interface UIQuestionnaireItem {
	/** Clave de su respuesta en `answers` y `name` de su control; única en el cuestionario. */
	readonly name: string
	/** El enunciado: el encabezado de la pregunta y el nombre accesible de su control. */
	readonly title: string
	/** Una ayuda bajo el enunciado, unida al control con `aria-describedby`. */
	readonly description?: string
	/** `single` (una opción, `UIRadioGroup`), `multiple` (varias, un `fieldset` de `UICheckbox`) o `text` (texto libre, `UIInput` o `UITextarea`). */
	readonly type: 'single' | 'multiple' | 'text'
	/** Las opciones de `single` y `multiple`. */
	readonly options?: readonly (string | UIQuestionnaireOption)[]
	/** Hay que responderla para avanzar y para enviar. */
	readonly required?: boolean
	/** Muestra el botón «Saltar», que avanza sin responder y borra lo escrito. Una pregunta `required` no se puede saltar. */
	readonly skippable?: boolean
	/** Con `type: 'text'`, el texto de ejemplo del campo. */
	readonly placeholder?: string
	/** Con `type: 'text'`, un `<textarea>` en lugar de un `<input>`. */
	readonly multiline?: boolean
	/** Con `type: 'text'` y sin `multiline`, el tipo del `<input>`: `text` (por defecto), `email`, `tel`, `url` o `number`. */
	readonly inputType?: 'text' | 'email' | 'tel' | 'url' | 'number'
	/** Con `type: 'text'`, el `autocomplete` del campo. */
	readonly autocomplete?: string
}

/** La respuesta a una pregunta: el texto de `single` y de `text`, o la lista de valores de `multiple`. */
export type UIQuestionnaireAnswer = string | readonly string[]

/**
 * Las respuestas de un cuestionario, un objeto por `name`: `{ role: 'Diseño', tools: ['Figma', 'Git'], notes: '…' }`.
 * Las preguntas sin responder o saltadas no aparecen.
 *
 * @since 1.15.0
 * @example `const answers = signal<UIQuestionnaireAnswers>({})`
 */
export type UIQuestionnaireAnswers = Readonly<Record<string, UIQuestionnaireAnswer>>

/**
 * Un cuestionario de varios pasos, que pregunta de una en una. Para un formulario que se ve entero usa `<UIForm>` con
 * sus campos.
 *
 * Sin JavaScript es un `<form>` con todas las preguntas a la vista, que se envía a `action` con `method` y la
 * validación nativa. Con JavaScript muestra una cada vez, con una barra de progreso y los botones Anterior, Saltar
 * (sólo en una `skippable` que no sea `required`), Siguiente y, al final, Enviar. Una `required` sin responder no deja
 * avanzar. La validación del script sólo mira `required`: el formato de un `email` o una `url` compruébalo en el
 * servidor.
 *
 * `model:answers` son las respuestas por `name`, y `model:step`, el paso actual desde 0; con `summary` hay un último
 * paso, el resumen, con un botón para editar cada respuesta. Sin `action` el envío nativo se cancela y las respuestas
 * llegan en `submit`; con `action`, el formulario se envía tras validar.
 *
 * **Accesibilidad.** Cada pregunta tiene su encabezado, que recibe el foco al aparecer, y su control lleva el enunciado
 * como nombre. «Pregunta 2 de 5» se anuncia, y el error se une a su control y lo recibe el foco. Enter en un campo hace
 * lo mismo que Siguiente.
 *
 * El espacio entre sus partes sale de `--ui-questionnaire-gap`.
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UIQuestionnaire label="Alta" bind:items="questions" model:answers="answers" summary on:submit="send" />
 * ```
 */
export type UIQuestionnaireProps = Omit<ElementAttributes<'form'>, 'class'> &
	UIPartProps<
		'base' | 'progress' | 'status' | 'bar' | 'question' | 'title' | 'optional' | 'description' | 'options' | 'error' | 'actions' | 'end' | 'summary' | 'summaryList' | 'summaryItem' | 'summaryTerm' | 'summaryAnswer',
		{
			/** Las preguntas, en el orden en que se hacen. */
			items: readonly UIQuestionnaireItem[]
			/** Nombre accesible del formulario (`aria-label`); por defecto, el mensaje `questionnaire.label`. */
			label?: string
			/** Añade un último paso con el resumen de las respuestas, editables, antes de enviar; `false` por defecto. */
			summary?: boolean
			/** Nivel de los encabezados de las preguntas, de `2` a `6`; `3` por defecto. */
			headingLevel?: 2 | 3 | 4 | 5 | 6
			/** Clases adicionales del `<form>`; equivale a `ui.base`. */
			class?: string
		}
	>
