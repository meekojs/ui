import type { ElementAttributes } from '@meekojs/meeko'

import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'
import type { FileRejection, RejectedFile } from '../../../utils/file-input'

export type { FileRejection, RejectedFile }

/**
 * Zona para elegir o soltar archivos. No sube nada: `on:select` entrega los archivos y la aplicación hace la subida,
 * con `loading` mientras dura y `error` si falla.
 *
 * `accept` y `max` valen igual para lo elegido que para lo soltado, que el navegador no filtra: lo que sobra sale por
 * `on:reject`. Sin `name`, el campo se vacía tras entregar los archivos, para poder elegir otra vez el mismo; con
 * `name`, los conserva y los envía el formulario. Sin JavaScript sigue siendo un campo de archivo. Dentro de
 * `<UIField>` o con `useForm`, `bind:field` da el `id`, el `name`, `aria-invalid` y `aria-describedby`.
 *
 * **Accesibilidad.** Es un `<input type="file">` nativo dentro de su `<label>`: se llega con el tabulador y `Enter` o
 * `Espacio` abren el diálogo. Los archivos rechazados se anuncian en una región `status` y el error, como `alert`.
 *
 * @since 2.2.0
 * @example
 * ```html
 * <UIFileInput
 *   label="Subir fotos"
 *   accept="image/*"
 *   multiple
 *   bind:max="5"
 *   bind:loading="pending.value"
 *   bind:error="error.value"
 *   on:select="(files) => upload(files)"
 * />
 * ```
 */
export type UIFileInputProps = Omit<ElementAttributes<'input'>, 'accept' | 'class' | 'max' | 'multiple' | 'type' | 'value'> &
	UIPartProps<
		'base' | 'zone' | 'input' | 'icon' | 'label' | 'description' | 'error',
		{
			/** Tipos que admite, como el `accept` del `<input type="file">`: extensiones (`.pdf`), tipos (`image/png`) y grupos (`image/*`), separados por comas. */
			accept?: string
			/** Permite elegir varios archivos a la vez. */
			multiple?: boolean
			/** Cuántos archivos toma como mucho cada vez, con `multiple`; sin `multiple` es uno. Los demás salen por `on:reject`. */
			max?: number
			/** Texto de la zona; por defecto, el mensaje `fileInput.chooseOne` o `fileInput.chooseMany`. Con `compact` sólo lo oyen los lectores de pantalla. */
			label?: string
			/** Forma compacta: un cuadrado con sólo el icono, para una rejilla de miniaturas; `label` sigue siendo su nombre accesible; `false` por defecto. */
			compact?: boolean
			/** Segunda línea de la zona, en texto atenuado (formatos, tamaño máximo); no se muestra con `compact`. */
			description?: string
			/** La aplicación está subiendo: la zona muestra el mensaje `fileInput.loading` con un indicador, `aria-busy`, y no admite más archivos. */
			loading?: boolean
			/** Mensaje de validación, bajo la zona; marca el control como inválido. Sin él se muestra el de `field`, salvo con `aria-describedby`. */
			error?: string
			/** Marca el control como inválido, sin mensaje. */
			invalid?: boolean
			/** Identificadores de los mensajes de ayuda; sin él, los de `field` o los del `<UIField>` que lo contiene. */
			describedBy?: string
			/** El campo de `useForm` (`form.field('x')`): da el `id`, el `name`, `aria-invalid` y `aria-describedby` que no lleguen por props. No guarda los archivos. */
			field?: UIFormField<unknown>
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	>
