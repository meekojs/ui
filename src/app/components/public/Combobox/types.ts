import type { UIParts } from '../../../types/theme'
import type { SelectBaseProps, SelectField } from '../Select/types'

/**
 * Valor del modelo de `<UICombobox>`: la opción elegida o `null` y, con `multiple`, un array de
 * opciones. Se infiere del tipo de `options` y de `multiple`.
 * @since 1.8.0
 * @example
 * ```ts
 * const color = signal<ComboboxModel<string, false>>(null); // string | null
 * const tags = signal<ComboboxModel<string, true>>([]);      // string[]
 * ```
 */
export type ComboboxModel<T, Multiple extends boolean = false> = Multiple extends true ? T[] : T | null

/**
 * Estado de una opción de `<UICombobox>`, el segundo parámetro del snippet `option`.
 * @since 1.8.0
 * @example
 * ```html
 * <snippet name="option" params="user, state">{user.name} <span if:when="state.selected">✓</span></snippet>
 * ```
 */
export interface ComboboxOptionState {
	/** La opción está elegida. */
	readonly selected: boolean
	/** Es la opción activa del teclado (`aria-activedescendant`). */
	readonly active: boolean
	/** No se puede elegir: está deshabilitada o se alcanzó `max`. */
	readonly disabled: boolean
}

/**
 * Lo que recibe una función `filter` de `<UICombobox>` además del texto buscado.
 * @since 1.8.0
 * @example
 * ```ts
 * const search: ComboboxFilter<User> = (query, { signal }) => api.users.get({ query: { q: query }, signal });
 * ```
 */
export interface ComboboxFilterContext<T> {
	/** Las opciones de la prop `options`. */
	readonly options: readonly T[]
	/** Se aborta cuando llega otra búsqueda o se cierra el componente: pásela a `fetch`. */
	readonly signal: AbortSignal
}

/**
 * Búsqueda propia de `<UICombobox searchable>`: recibe el texto (nunca vacío; con la búsqueda
 * vacía se muestran `options`) y devuelve las opciones que se muestran, o una promesa de ellas para
 * buscar en el servidor. Mientras la promesa no resuelve, el componente está cargando
 * (`data-loading`, `aria-busy` y el snippet `loading`).
 * @since 1.8.0
 * @example
 * ```ts
 * const byPrefix: ComboboxFilter<string> = (query, { options }) => options.filter((option) => option.startsWith(query));
 * ```
 */
export type ComboboxFilter<T> = (query: string, context: ComboboxFilterContext<T>) => readonly T[] | PromiseLike<readonly T[]>

/**
 * Snippets de `<UICombobox>`, tipados con el tipo de sus opciones.
 * @since 1.8.0
 * @example
 * ```html
 * <UICombobox model="user" searchable bind:options="users.value" by="id">
 *   <snippet name="option" params="user, state">{user.name}</snippet>
 *   <snippet name="value" params="user">{user.name}</snippet>
 *   <snippet name="empty">Nadie con ese nombre</snippet>
 * </UICombobox>
 * ```
 */
export interface ComboboxSnippets<T> {
	/** Contenido de cada opción de la lista; sin él, su etiqueta. */
	option?: [option: T, state: ComboboxOptionState]
	/** Cómo se muestra cada valor elegido en el disparador; sin él, las etiquetas separadas por comas. */
	value?: [option: T]
	/** Encabezado de un grupo de `groupBy`; sin él, su nombre. */
	group?: [name: string]
	/** Lo que se muestra cuando no hay opciones; sin él, `select.empty` de `ui.messages` («Sin resultados» en español). */
	empty?: []
	/** Lo que se muestra mientras una búsqueda asíncrona carga. */
	loading?: []
}

/**
 * `<UICombobox>` es la lista de `<UISelect>` con lo que éste no tiene: un campo en el que escribir (`searchable`), un
 * filtro propio, también asíncrono, y opciones nuevas (`creatable`). Si las opciones son pocas y fijas, usa
 * `<UISelect>`; para una paleta de búsqueda que lleva a páginas o ejecuta órdenes, `<UICommandPalette>`.
 *
 * Envía su valor con el `<form>` y se conecta a `useForm` con `bind:field`. Sin JavaScript no hay lista. `T` y
 * `Multiple` se infieren de la etiqueta. Se autoimporta en `app/`.
 *
 * La lista es al menos tan ancha como el campo y como mucho `--ui-select-list-max-width`; si es más alta que
 * `--ui-popover-max-height`, se desplaza.
 *
 * **Accesibilidad.** El disparador es un `combobox` y la lista un `listbox`: dale nombre con un `<label for>`, con
 * `<UIField>` o con `label`. El foco se queda en el disparador; las flechas mueven la opción activa e `Intro` la elige.
 * Con `searchable`, `Inicio`, `Fin` y `Espacio` son del texto. `Esc`, un clic fuera o sacar el foco cierran la lista, y
 * al buscar se anuncia si carga, si no hay nada o cuántas opciones quedan.
 *
 * @since 1.8.0
 * @since 1.16.0 Sin búsqueda, el disparador lleva la flecha de `<UISelect>`, y la opción elegida, su marca.
 * @example
 * ```html
 * <UICombobox model="tags" multiple searchable bind:options="tags" groupBy="category" bind:max="3" />
 * <UICombobox model="person" searchable creatable bind:options="people" on:create="addPerson" />
 * ```
 */
export interface UIComboboxProps<T, Multiple extends boolean = false> extends SelectBaseProps<T>, UIParts<'base' | 'trigger' | 'value' | 'valueItem' | 'placeholder' | 'chevron' | 'list' | 'group' | 'groupLabel' | 'option' | 'indicator' | 'empty' | 'clear' | 'error' | 'values' | 'chips' | 'chip' | 'loading' | 'field' | 'arrow' | 'arrowIcon'> {
	/** Con `true`, el modelo es un array y cada opción se alterna. */
	readonly multiple?: Multiple
	/** Convierte el disparador en un campo de texto que filtra las opciones; `false` por defecto. */
	readonly searchable?: boolean
	/** Búsqueda propia, síncrona o asíncrona; por defecto, la etiqueta contiene el texto, sin distinguir acentos ni mayúsculas. */
	readonly filter?: ComboboxFilter<T>
	/** Con `multiple`, cuántas opciones se pueden elegir como mucho. */
	readonly max?: number
	/**
	 * Con `searchable`, cuando lo escrito no coincide con ninguna opción (sin distinguir acentos ni mayúsculas) la lista
	 * acaba con «Crear «texto»». Elegirlo lanza `create` con el texto, sin tocar el modelo: la aplicación añade la
	 * opción a `options` y la elige (o guarda el texto en su campo de `useForm`). Mientras una búsqueda asíncrona carga no se
	 * ofrece.
	 *
	 * @since 2.0.0
	 */
	readonly creatable?: boolean
	/** El campo de `useForm` (`form.field('x')`): su `id`, su `name`, su valor, `aria-invalid` y `aria-describedby`. */
	readonly field?: SelectField<ComboboxModel<T, Multiple>>
}

/**
 * The props as the controller reads them: the field's value of any type.
 *
 * @internal
 */
export type ComboboxSettings<T> = Omit<UIComboboxProps<T, boolean>, 'field'> & {
	readonly field?: Omit<SelectField<unknown>, 'value'> & { readonly value: { value: unknown } }
}
