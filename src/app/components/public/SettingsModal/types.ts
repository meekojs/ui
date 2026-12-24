import type { UIPartProps } from '../../../types/theme'
import type { UIItemIcon } from '../IconButton/types'
import type { UIModalProps } from '../Modal/types'

/**
 * Una sección de `<UISettingsModal>`.
 *
 * @since 2.1.0
 * @example
 * ```ts
 * const section: UISettingsSection = { value: 'security', label: 'Seguridad', description: 'Contraseña y sesiones abiertas.' }
 * ```
 */
export interface UISettingsSection<Value extends string = string> {
	/** Identifica la sección: es el valor del modelo `section` y el nombre de su snippet, `section-<value>`. */
	readonly value: Value
	/** Texto en la navegación y título de la sección. */
	readonly label: string
	/** Texto bajo el título de la sección. */
	readonly description?: string
	/**
	 * Trazo SVG de un icono decorativo, en una rejilla de 16 por 16, o el nombre de un icono del paquete (`globe`). Con el
	 * snippet `icon` es lo que ese snippet entienda, por ejemplo el nombre de un icono de `<UIIcon>` (`lucide:store`).
	 */
	readonly icon?: UIItemIcon | (string & {})
}

/**
 * Un grupo de secciones de `<UISettingsModal>`, con su título en la navegación.
 *
 * @since 2.1.0
 * @example
 * ```ts
 * const group: UISettingsGroup = { title: 'Tu cuenta', sections: [{ value: 'account', label: 'Cuenta' }] }
 * ```
 */
export interface UISettingsGroup<Value extends string = string> {
	/** Título del grupo; en una pantalla estrecha sólo lo lee un lector de pantalla. */
	readonly title?: string
	/** Las secciones, en orden. */
	readonly sections: readonly UISettingsSection<Value>[]
}

/**
 * Snippets de `<UISettingsModal>`: `section-<value>` es el contenido de una sección y `section`, el de las que no tienen
 * el suyo. `icon` pinta el icono de cada sección que lleva `icon`.
 *
 * @since 2.1.0
 * @example
 * ```html
 * <UISettingsModal title="Configuración" model="open" bind:groups="groups">
 * 	<snippet name="icon" params="section"><UIIcon bind:name="iconName(section)" /></snippet>
 * 	<snippet name="section-account"><AccountSettings /></snippet>
 * </UISettingsModal>
 * ```
 */
export interface UISettingsModalSnippets<Value extends string = string> {
	/** El contenido de la sección con ese `value`. */
	[value: `section-${string}`]: []
	/** Contenido de las secciones sin su propio `section-<value>`. */
	section?: [section: UISettingsSection<Value>]
	/** El icono de una sección que lleva `icon`, en lugar del trazo SVG. */
	icon?: [section: UISettingsSection<Value>]
}

/**
 * `<UISettingsModal>` es el modal de configuración de una aplicación: un `<UIModal>` ancho con la navegación de las
 * secciones (`groups`) a un lado y la elegida al otro, con su título y su descripción. Para un formulario suelto basta
 * `<UIModal>`, y para ajustes con su propia dirección, una página.
 *
 * El modelo por defecto lo abre y `model:section` es el `value` de la sección elegida; con uno que no está en `groups`
 * se ve la primera. No lo guarda en la URL: para enlazar a una sección usa `useModal().openFromUrl()` o tu ruta. Sólo
 * se monta la sección que se ve, y ninguna hasta que se abre, así que lo escrito sin guardar se pierde al cambiar:
 * `beforeSectionChange` pregunta antes y `keepMounted` conserva las visitadas.
 *
 * Sus medidas son `--ui-settings-modal-width`, `--ui-settings-modal-height` y `--ui-settings-modal-nav-width`; el
 * tamaño no cambia de una sección a otra. En una pantalla estrecha la navegación pasa a una fila que se desplaza,
 * encima de la sección, y los títulos de grupo sólo los lee un lector de pantalla.
 *
 * **Accesibilidad.** La navegación es un `<nav>` de botones, no pestañas: se recorren con `Tab` y se eligen con `Enter`
 * o `Espacio`, y la actual lleva `aria-current`. Al abrirse, el foco va al botón de la sección elegida; `Esc` y un clic
 * fuera lo cierran (`closeOnEscape`, `closeOnBackdrop`) y el foco vuelve a donde estaba.
 *
 * @since 2.1.0
 * @example
 * ```html
 * <UISettingsModal title="Configuración" model="open" model:section="section" bind:groups="groups">
 * 	<snippet name="section-account"><AccountSettings /></snippet>
 * 	<snippet name="section-security"><SecuritySettings /></snippet>
 * </UISettingsModal>
 * ```
 */
export type UISettingsModalProps<Value extends string = string> = UIPartProps<
	'base' | 'heading' | 'title' | 'description' | 'close' | 'body' | 'nav' | 'group' | 'groupTitle' | 'list' | 'item' | 'link' | 'icon' | 'label' | 'panel' | 'panelHeading' | 'panelTitle' | 'panelDescription',
	{
		/** Título y nombre accesible del diálogo. */
		readonly title: string
		/** Los grupos de secciones, en orden. Deja fuera las que el usuario no puede abrir. */
		readonly groups: readonly UISettingsGroup<Value>[]
		/** Descripción bajo el título, asociada mediante `aria-describedby`. */
		readonly description?: string
		/** Nombre accesible de la navegación; por defecto, `settingsModal.sections` de los mensajes. */
		readonly navLabel?: string
		/** Permite descartar con Escape; `true` por defecto. */
		readonly closeOnEscape?: boolean
		/** Permite descartar con un clic en el fondo; `true` por defecto. */
		readonly closeOnBackdrop?: boolean
		/** Se consulta antes de descartar el modal, como en `<UIModal>`: con `false`, sigue abierto. Para el cambio de sección está `beforeSectionChange`. */
		readonly beforeDismiss?: UIModalProps['beforeDismiss']
		/**
		 * Se consulta cuando el usuario elige otra sección, con su `value` y el de la actual: con `false`, o una promesa de
		 * `false`, sigue en la que está, por ejemplo porque tiene cambios sin guardar. Escribir tú el modelo `section` no la consulta.
		 *
		 * @since 2.2.0
		 * @example `<UISettingsModal title="Configuración" model="open" bind:groups="groups" bind:beforeSectionChange="() => !dirty.value || confirmDiscard()" />`
		 */
		readonly beforeSectionChange?: (next: Value, current: Value) => boolean | Promise<boolean>
		/**
		 * Conserva montadas las secciones ya visitadas, ocultas, también al cerrar el modal: lo escrito sin guardar sigue ahí al
		 * volver. Cada una se monta la primera vez que se ve.
		 *
		 * @since 2.2.0
		 */
		readonly keepMounted?: boolean
		/** Nombre accesible del botón de cierre; usa los mensajes de UI por defecto. */
		readonly closeLabel?: string
		/** Clases adicionales del `<dialog>`; equivale a `ui.base`. */
		readonly class?: string
	}
>
