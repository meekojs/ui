import type { UIFormField } from '../../../types/forms'
import type { UIPartProps } from '../../../types/theme'

/** Ancho del control de un campo. */
export type UIFieldWidth = 'auto' | 'xs' | 'sm' | 'md' | 'full'

/** Props de `<UIField>` comunes a sus dos formas, con `id` o con `field`. */
interface UIFieldOwnProps {
	/** Texto de la etiqueta del control. */
	label: string
	/** Explicación debajo del control; mientras hay un error, no se muestra. */
	description?: string
	/** Ayuda adicional, conservada al mostrar un error. */
	hint?: string
	/** Contador que calcula la aplicación, como `10/200`, junto a `hint`. */
	counter?: string | number
	/** Mensaje de validación; gana al de `field`. */
	error?: string
	/** Pinta el asterisco de obligatorio en la etiqueta; no valida ni marca el control. */
	required?: boolean
	/**
	 * Ancho del control, no el de la etiqueta ni el de la ayuda: `full` (el de su contenedor, por defecto), `md`, `sm`
	 * o `xs`, o `auto`, que estrecha los de un dato corto (un número, una fecha o una hora) y deja enteros los demás.
	 * `ui.defaults.field.width` cambia el valor de base.
	 *
	 * @since 2.2.0
	 */
	width?: UIFieldWidth
	/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
	class?: string
}

/** Cómo sabe `<UIField>` el `id` de su control: por `id`, o por el campo de `useForm`. */
type UIFieldSource =
	| {
			/** ID del control. */
			id: string
			/**
			 * El campo de `useForm` (`form.field('x')`): su `id`, si no hay `id`, y su mensaje de error, si no hay `error`.
			 *
			 * @since 1.15.0
			 */
			field?: UIFormField<unknown>
	  }
	| {
			/** ID del control; sin él, el de `field`. */
			id?: string
			/**
			 * El campo de `useForm` (`form.field('x')`): su `id`, si no hay `id`, y su mensaje de error, si no hay `error`.
			 *
			 * @since 1.15.0
			 */
			field: UIFormField<unknown>
	  }

/**
 * Envuelve un control con su etiqueta, su ayuda, su error y un contador. Muchos componentes de elección, como
 * `UICheckbox`, ya traen su etiqueta; para agrupar varios campos, `UIFieldGroup`.
 *
 * El `id` del control llega por `id` o por `field` (`form.field('x')` de `useForm`), que también da el mensaje de
 * error. El error sustituye a la descripción; `hint` se mantiene. El snippet `default` recibe
 * `(id, describedBy, invalid)` para pasárselos al control; un control de la librería con el mismo `id` toma
 * `describedBy` solo, salvo que reciba uno propio, y uno con otro `id` no.
 *
 * **Accesibilidad.** La etiqueta es un `<label>` del `id` del control, y el error se anuncia como `alert`. `required`
 * sólo pinta un asterisco que no se lee: pon `required` también en el control.
 *
 * @example `<UIField id="comment" label="Comentario" hint="Opcional" counter="10/200" />`
 * @example `<UIField bind:field="form.field('email')" label="Correo" />`
 */
export type UIFieldProps = UIPartProps<'base' | 'label' | 'content' | 'description' | 'error' | 'meta' | 'hint' | 'counter', UIFieldOwnProps & UIFieldSource>
