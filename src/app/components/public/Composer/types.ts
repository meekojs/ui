import type { ElementAttributes } from '@meekojs/meeko'

import type { ComposerSubmitOn } from '../../../lib/forms/composer'
import type { UIRadius } from '../../../lib/theme/look'
import type { UIPartProps } from '../../../types/theme'

export type { ComposerSubmitOn }

/** Tamaño de la caja de un `UIComposer`. */
export type UIComposerSize = 'sm' | 'md' | 'lg'
/** Radio del contorno de un `UIComposer`. */
export type UIComposerRadius = UIRadius

/**
 * Lo que `<UIComposer>` pasa al snippet `submit`: si espera una respuesta (`loading`) y si lo escrito se puede enviar
 * (`canSubmit`: hay texto, o `allowEmpty`, y no está desactivado ni esperando).
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UIComposer on:submit="send">
 * 	<snippet name="submit" params="state"><UIButton type="submit" bind:disabled="!state.canSubmit">Enviar</UIButton></snippet>
 * </UIComposer>
 * ```
 */
export interface ComposerSubmitState {
	/** Hay una respuesta en camino: el botón por defecto es el de detener. */
	readonly loading: boolean
	/** Lo escrito se puede enviar ahora. */
	readonly canSubmit: boolean
}

/**
 * Snippets de `<UIComposer>`: `attachments` es la fila de adjuntos encima del texto, `actions` los botones al inicio de
 * la fila inferior, `submit` sustituye al botón de enviar y detener y `footer` es el texto tenue bajo la caja.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UIComposer on:submit="send">
 * 	<snippet name="actions"><UIIconButton label="Adjuntar" icon="plus" size="sm" /></snippet>
 * 	<snippet name="footer">Enter envía, Mayús + Enter salta de línea.</snippet>
 * </UIComposer>
 * ```
 */
export interface ComposerSnippets {
	/** Los adjuntos del mensaje, encima del texto: un `<UIAttachmentGroup>` con sus `<UIAttachment>`. */
	attachments?: []
	/** Botones al inicio de la fila inferior: adjuntar, elegir el modelo… */
	actions?: []
	/** Sustituye al botón de enviar y detener; recibe `{ loading, canSubmit }`. */
	submit?: [state: ComposerSubmitState]
	/** Texto tenue bajo la caja, fuera del borde: un aviso legal o la ayuda del teclado. */
	footer?: []
}

/**
 * Lo que `<UIComposer>` expone a su padre por una `ref:`.
 *
 * @since 1.16.0
 * @example
 * ```ts
 * const composer = useElementRef('composer')
 * const reply = (text: string) => { composer.value?.focus() }
 * ```
 */
export interface ComposerExposed {
	/** Pone el foco en el campo de texto. */
	focus(): void
	/** Vacía el campo y le devuelve su altura mínima. */
	clear(): void
}

/**
 * La caja para escribir el siguiente mensaje de una conversación, con personas o con un modelo: un `<form>` con aspecto
 * de un solo campo, un `<textarea>` que crece con el texto, una fila de acciones y el botón de enviar. Para un texto
 * largo dentro de un formulario usa `<UITextarea>`. En `<UILayoutChat>` va en el snippet `composer`.
 *
 * El valor es el `model`. El campo crece de `rows` a `maxRows` líneas y luego se desplaza. Al enviar emite `submit` con
 * el texto recortado y vacía el campo; no envía un texto vacío (salvo `allowEmpty`), ni con `disabled` o `loading`. Con
 * `loading` el botón pasa a detener y emite `stop`.
 *
 * Con `name` y `action` el formulario es nativo y funciona sin JavaScript: emite `submit` y lo deja enviarse sin
 * vaciarlo. Los atributos del campo, como `maxlength` o `required`, llegan al `<textarea>`, y los demás, al `<form>`.
 * Por una `ref:` expone `focus()` y `clear()`.
 *
 * **Accesibilidad.** Con `submitOn="enter"` Enter envía y Mayús+Enter salta de línea; con `mod-enter` envía Ctrl o
 * Cmd+Enter. En una pantalla táctil, con `enter`, Enter salta de línea y se envía con el botón. No envía mientras un
 * método de entrada compone texto. El campo se llama con `label` y lo describe el snippet `footer`.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UIComposer model="draft" placeholder="Escribe un mensaje" bind:loading="replying.value" on:submit="send" on:stop="cancel">
 * 	<snippet name="footer">El asistente puede equivocarse.</snippet>
 * </UIComposer>
 * ```
 */
export type UIComposerProps = Omit<ElementAttributes<'form'>, 'class'> &
	UIPartProps<
		'base' | 'field' | 'attachments' | 'input' | 'toolbar' | 'actions' | 'submit' | 'footer',
		{
			/** Tamaño de la caja: `sm`, `md` (por defecto) o `lg`. */
			size?: UIComposerSize
			/** Radio del contorno, de `none` a `full`; `"lg"` por defecto. */
			radius?: UIComposerRadius
			/** Líneas con las que empieza el campo; `1` por defecto. */
			rows?: number
			/** Líneas a las que deja de crecer; a partir de ahí se desplaza. `8` por defecto. */
			maxRows?: number
			/** Qué tecla envía: `enter` (por defecto; `Mayús`+`Enter` salta de línea) o `mod-enter` (`Ctrl`/`Cmd`+`Enter`). */
			submitOn?: ComposerSubmitOn
			/** Envía aunque no haya texto, para mensajes de sólo adjuntos; `false` por defecto. */
			allowEmpty?: boolean
			/** Vacía el campo al enviar, si el formulario no es nativo (sin `action`); `true` por defecto. */
			clearOnSubmit?: boolean
			/** Llega una respuesta: el botón pasa a «Detener» y no se envía hasta que acabe. */
			loading?: boolean
			/** Desactiva el campo y los botones. */
			disabled?: boolean
			/** Texto de ayuda del campo vacío. */
			placeholder?: string
			/** Nombre del campo en el envío del formulario. */
			name?: string
			/** Máximo de caracteres del texto. */
			maxlength?: number
			/** Mínimo de caracteres del texto, para el envío nativo. */
			minlength?: number
			/** El campo es obligatorio en el envío nativo. */
			required?: boolean
			/** El campo se puede leer y seleccionar, pero no cambiar. */
			readonly?: boolean
			/** Corrección ortográfica del navegador; la del documento por defecto. */
			spellcheck?: boolean
			/** Pone el foco en el campo al cargar. */
			autofocus?: boolean
			/** Nombre accesible del campo; por defecto, el mensaje `composer.label`. */
			label?: string
			/** Nombre accesible del botón de enviar; por defecto, el mensaje `composer.send`. */
			sendLabel?: string
			/** Nombre accesible del botón de detener; por defecto, el mensaje `composer.stop`. */
			stopLabel?: string
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
