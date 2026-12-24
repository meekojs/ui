import type { UIPartProps } from '../../../types/theme'

/** Elemento de una lista de descripciones. @example const item: UIDescriptionItem = { label: 'Estado', value: 'Activo' } */
export interface UIDescriptionItem {
	/** Término, único dentro de la lista. */
	label: string
	/** Valor presentado por la aplicación. */
	value: string | number
	/** Contexto del valor. */
	detail?: string
	/** El valor es código o una ruta: se pinta en `<code>`, en monoespaciada. */
	code?: boolean
	/** Con `code`, texto de ayuda del valor, como un hash completo tras uno abreviado. */
	title?: string
	/** `lang` de la etiqueta, si está en otro idioma que el valor. */
	labelLang?: string
}

/**
 * Lista de datos: cada uno con su término, su valor y un detalle opcional. Sirve para la ficha de algo concreto. Para
 * una cifra destacada usa `<UIStat>`, y para varias filas con las mismas columnas, `<UITable>`.
 *
 * Las columnas dependen del ancho de la pantalla: por debajo de 40rem hay siempre una. Sin JavaScript se ve igual, y no
 * tiene variables `--ui-description-list-*` propias.
 *
 * **Accesibilidad.** Es un `<dl>` con un grupo por dato: el término en `<dt>`, y el valor y el detalle en sendos
 * `<dd>`. Con `code`, el valor va en `<code>`; su `title` es una ayuda que sólo se ve con el puntero, así que no pongas
 * ahí nada imprescindible.
 *
 * @example `<UIDescriptionList bind:items="facts" bind:columns="2" />`
 */
export type UIDescriptionListProps = UIPartProps<
	'base' | 'item' | 'label' | 'value' | 'code' | 'detail',
	{
		/** Datos en orden de lectura. */
		items: readonly UIDescriptionItem[]
		/**
		 * Columnas en espacios amplios, una en móvil; `1` por defecto. Acepta número o cadena, como `columns` de `<UIFieldGroup>`.
		 *
		 * @since 2.2.0 Acepta también la cadena.
		 */
		columns?: 1 | 2 | 3 | '1' | '2' | '3'
		/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
		class?: string
	}
>
