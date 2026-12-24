import type { ElementAttributes, ReadonlySignal } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/**
 * Lo que `<UIFormErrors>` lee de `useForm`: los mensajes, el mensaje general, cuántos envíos hubo y el `id` de cada
 * campo. Cualquier `Form` lo cumple.
 *
 * @since 2.1.0
 * @example
 * ```ts
 * const form: UIErrorsForm = useForm({ initial: { email: '' }, submit: save })
 * ```
 */
export interface UIErrorsForm {
	/** Mensaje que no es de ningún campo. */
	readonly error: ReadonlySignal<null | string>
	/** Primer mensaje de cada campo, por su ruta. */
	readonly errors: ReadonlySignal<Readonly<Record<string, string | undefined>>>
	/** Envíos que llegaron a validarse. */
	readonly submitCount: ReadonlySignal<number>
	/** El campo de una ruta. */
	field(path: string): { readonly id: string }
}

/**
 * Resumen de los errores de un formulario de `useForm`, para arriba del formulario: un aviso con un enlace por campo,
 * más el mensaje general. Para el error de un solo campo ya están `<UIField>` y el propio control.
 *
 * Los errores de los campos aparecen tras el primer envío que se valida, no mientras se rellena, y cada línea
 * desaparece al corregir su campo; el mensaje general se muestra siempre que lo haya. Sin nada que decir no pinta nada.
 * Los demás atributos llegan al aviso.
 *
 * **Accesibilidad.** Es un `<UIAlert color="danger">`, con `role="alert"`. Cada error es un enlace real al `id` del
 * control, que también funciona sin JavaScript; con él, pulsarlo lleva el foco al control y lo centra en la pantalla.
 *
 * @since 2.1.0
 * @example
 * ```html
 * <form novalidate on:submit="form.submit">
 *   <UIFormErrors bind:form="form" bind:labels="{ email: 'Correo' }" />
 *   <UIAutoField label="Correo" bind:field="form.field('email')" />
 * </form>
 * ```
 */
export type UIFormErrorsProps = Omit<ElementAttributes<'section'>, 'class' | 'form' | 'role' | 'title'> &
	UIPartProps<
		'base' | 'list' | 'link',
		{
			/** El formulario de `useForm` del que salen los mensajes y los `id` de los controles. */
			form: UIErrorsForm
			/** Título del aviso cuando hay campos por revisar; por defecto, el mensaje `formErrors.title`. */
			title?: string
			/** Nombre de cada campo por su ruta, que se escribe delante de su mensaje; sin él, sólo el mensaje. */
			labels?: Readonly<Record<string, string>>
			/** Clases adicionales del aviso; equivale a `ui.base`. */
			class?: string
		}
	>
