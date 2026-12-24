import type { UIParts } from '../../../types/theme'

/**
 * Una pestaña de `<UITabs>`.
 * @since 1.8.0
 * @example
 * ```ts
 * const items: UITabsItem<'account' | 'team'>[] = [{ value: 'account', label: 'Cuenta' }, { value: 'team', label: 'Equipo', disabled: true }]
 * ```
 */
export interface UITabsItem<Value extends string = string> {
	/** Identifica la pestaña: es el valor del modelo y el nombre de su snippet, `panel-<value>`. */
	readonly value: Value
	/** Texto de la pestaña, salvo que el snippet `tab` pinte otra cosa. */
	readonly label: string
	/** No se puede elegir, y las flechas la saltan. */
	readonly disabled?: boolean
}

/**
 * Snippets de `<UITabs>`: `panel-<value>` es el contenido de una pestaña y `panel`, el de las que no
 * tienen el suyo. `tab` sustituye el texto de cada pestaña.
 * @since 1.8.0
 * @example
 * ```html
 * <UITabs bind:items="items"><snippet name="panel-account">Tu cuenta</snippet></UITabs>
 * ```
 */
export interface TabsSnippets<Value extends string = string> {
	/** El contenido de la pestaña con ese `value`. */
	[value: `panel-${string}`]: []
	/** Contenido de las pestañas sin su propio `panel-<value>`. */
	panel?: [item: UITabsItem<Value>]
	/** Contenido de cada pestaña; sin él, su `label`. */
	tab?: [item: UITabsItem<Value>]
	/**
	 * Lo que se pinta en un panel mientras su contenido carga (un componente de dentro con `await useApi(…)`), en lugar
	 * de un esqueleto. Cada panel espera por separado.
	 *
	 * @since 2.2.0
	 */
	loading?: []
	/**
	 * Lo que se pinta en un panel cuando su contenido no se pudo cargar, con el error y `retry`, que vuelve a cargarlo; sin
	 * él, un aviso con «Reintentar».
	 *
	 * @since 2.2.0
	 */
	error?: [error: Error, retry: () => void]
}

/**
 * Pestañas que cambian un panel de la misma página. Para pestañas que cambian de ruta, `<UINavigationTabs>`, que son
 * enlaces.
 *
 * El modelo es el `value` elegido; sin él, la primera pestaña habilitada. El contenido de cada una va en el snippet
 * `panel-<value>`. La elegida ya se ve en el HTML del servidor. Un panel con contenido que carga espera por separado,
 * con `loading` y `error`, y con `lazy` no se monta hasta que se visita. En un formulario por pasos, enfoca el campo
 * con error desde `on:shown`.
 *
 * **Accesibilidad.** `tablist`, `tab` y `tabpanel`; nombra la lista con `label` o `labelledBy`. Las flechas cambian de
 * pestaña y vuelven al otro extremo, saltando las deshabilitadas (se invierten de derecha a izquierda), e `Inicio` y
 * `Fin` van a la primera y a la última. El tabulador entra en la elegida y sigue en su panel.
 *
 * @since 1.8.0
 * @example
 * ```html
 * <UITabs model="tab" label="Ajustes" bind:items="[{ value: 'account', label: 'Cuenta' }, { value: 'team', label: 'Equipo' }]">
 *   <snippet name="panel-account">Tu cuenta</snippet>
 *   <snippet name="panel-team">Tu equipo</snippet>
 * </UITabs>
 * ```
 */
export type UITabsProps<Value extends string = string> = UIParts<'base' | 'list' | 'tab' | 'indicator' | 'panel'> & {
	/** Las pestañas, en orden: cada una con su `value`, su `label` y, si no se puede elegir, `disabled`. */
	readonly items: readonly UITabsItem<Value>[]
	/** Nombre accesible de la lista de pestañas (`aria-label`). */
	readonly label?: string
	/** `aria-labelledby` de la lista de pestañas, si un título visible ya la nombra. */
	readonly labelledBy?: string
	/** Clases del elemento raíz; equivale a `ui.base`. */
	readonly class?: string
	/** `id` del elemento raíz. */
	readonly id?: string
	/**
	 * Monta el contenido de cada panel la primera vez que se visita, en lugar de con la página, y lo conserva al cambiar
	 * de pestaña. Lo que carga (`await useApi(…)` en un componente del panel) se pide entonces, con el snippet `loading`
	 * mientras llega. Sin ella, todos los paneles van en el HTML del servidor.
	 *
	 * @since 2.2.0
	 * @example `<UITabs model="tab" lazy bind:items="items"><snippet name="panel-team"><TeamMembers /></snippet></UITabs>`
	 */
	readonly lazy?: boolean
	/**
	 * Milisegundos que espera antes de pintar `loading`, para que una carga rápida no parpadee; 0 por defecto.
	 *
	 * @since 2.2.0
	 */
	readonly loadingDelay?: number
}
