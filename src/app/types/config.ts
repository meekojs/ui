import type { UIDefaultsByComponent } from './defaults.generated'
import type { UIMessageOverrides } from './messages'

/** Aplana una intersección para que el editor muestre las claves como un solo objeto. */
type Simplify<T> = { [K in keyof T]: T[K] } & {}

/**
 * Dónde van las acciones de una `UICard` respecto a su título: `inline` a su lado, `below` siempre debajo y
 * `auto` debajo cuando la cabecera de la card es estrecha.
 *
 * @since 1.10.0
 * @example `<UICard title="Pedidos" actionsWrap="auto">…</UICard>`
 */
export type UICardActionsWrap = 'inline' | 'below' | 'auto'

/**
 * Lo que `ui.defaults` acepta de un componente a partir de sus props `P`: `class`, que se suma a la de cada
 * instancia; `ui`, con clases por parte, si el componente tiene varias; y, en algunos componentes, el valor de base
 * de las props `K`.
 *
 * @since 1.10.0
 * @since 3.0.0 el primer parámetro son las props del componente; antes era su receta.
 * @example
 * ```ts
 * import type { UIComponentDefaults, UIStatProps } from '@meekojs/ui/runtime'
 *
 * type StatDefaults = UIComponentDefaults<UIStatProps> // { class?: string; ui?: { base?, label?, value?, … } }
 * ```
 */
export type UIComponentDefaults<P, K extends keyof P = never> = Simplify<
	{
		/** Clases que se suman a las de cada instancia en su elemento raíz (allí donde llega su `class`). */
		readonly class?: string
	} & Readonly<Partial<Pick<P, K | Extract<'ui', keyof P>>>>
>

/**
 * Valores por defecto por aplicación, por componente: la clave es su nombre en camelCase sin el prefijo
 * (`card` es `UICard`, `descriptionList` es `UIDescriptionList`). Cada componente que acepta `class` o `ui`
 * admite aquí las dos, que **se suman** a las de cada instancia: primero las del componente, después las de
 * `ui.defaults` y al final las de la instancia, sin fusionarlas. En un conflicto decide la cascada: las
 * reglas sin capa de la aplicación ganan a las de UI.
 *
 * Además, algunos componentes admiten un valor de base de sus variantes de apariencia general, como `variant`, `color`,
 * `size` o `padding`: los de cada uno están en su clave. La prop explícita de la instancia gana siempre. Los mensajes
 * (`alert`, `toast`) toman `variant` y `color` sólo por instancia.
 *
 * @since 1.10.0 acepta `class` y `ui` en cada componente, y `padding`, `density`, `actionsWrap` en `card` y
 * `density` en `table`. Antes sólo admitía las variantes de `button`, `link` y `card`.
 * @since 1.12.0 acepta `variant`, `color`, `size` y `radius` en `input`, `variant`, `color` y `radius` en
 * `badge` y `avatar` (que deja `shape`), y ya no `appearance` ni `tone`.
 * @since 1.16.0 `code` (`variant`, `color` y `size`), `fieldGroup` (`gap`), `numberInput` (`size`), `progress`
 * (`color`, `size` y `variant`), `sectionHeader`, `splitView`, `statusDot` (`color` y `size`), `steps`
 * (`variant`, `orientation`, `size` y `color`), `text` y `textLink` (`color` y `underline`).
 * @example
 * ```ts
 * export default defineMeekoConfig({
 * 	modules: ['@meekojs/ui'],
 * 	ui: {
 * 		defaults: {
 * 			card: { padding: 'sm', ui: { header: 'panel-card-header' } },
 * 			table: { density: 'compact', class: 'panel-table' },
 * 			stat: { ui: { value: 'panel-stat-value' } },
 * 		},
 * 	},
 * })
 * ```
 */
export interface UIDefaults extends UIDefaultsByComponent {}

/**
 * Sustituciones de los tokens `--ui-*` para una aplicación; admiten valores CSS o referencias a sus
 * variables. `DESIGN.md` explica cada token.
 *
 * Un color de marca (`primary`, `secondary`, `success`, `info`, `warning` o `danger`) es el paso 9 de su escala, en
 * los dos temas: el resto de pasos y su texto se derivan de él en el navegador (`styles/palette.css`), así que un
 * literal, un `var(…)` o cualquier color CSS cambian la escala entera.
 *
 * @example
 * ```ts
 * export default defineMeekoConfig({
 * 	modules: ['@meekojs/ui'],
 * 	ui: { tokens: { primary: '#2563eb', radius: '0.5rem' } },
 * })
 * ```
 */
export interface UITokens {
	/** El color primario: un color literal genera su escala; otro valor sustituye `--ui-color-primary` y el paso 9. */
	readonly primary?: string
	readonly primaryHover?: string
	readonly onPrimary?: string
	readonly surface?: string
	readonly surfaceHover?: string
	readonly text?: string
	readonly textSoft?: string
	readonly muted?: string
	readonly border?: string
	/**
	 * Borde fuerte: el de un panel discreto (`--ui-color-border-strong`) y el de los controles de formulario
	 * (`--ui-color-control-border`, que es `--ui-border-strong` en la página y en las superficies neutras). Debe
	 * llegar a 3:1 sobre el fondo de la página y el de los campos.
	 */
	readonly borderStrong?: string
	readonly controlPadding?: string
	/** El color de peligro: un color literal genera su escala; otro valor sustituye los pasos 9 y 11. */
	readonly danger?: string
	/** El color secundario: un color literal genera su escala; otro valor sustituye el paso 9. */
	readonly secondary?: string
	/** El color de éxito: un color literal genera su escala; otro valor sustituye `--ui-color-success` y el paso 9. */
	readonly success?: string
	/** El color informativo: un color literal genera su escala; otro valor sustituye `--ui-color-info` y el paso 9. */
	readonly info?: string
	/** El color de aviso: un color literal genera su escala; otro valor sustituye `--ui-color-warning` y el paso 9. */
	readonly warning?: string
	/**
	 * El color del anillo de foco de la página y de las superficies neutras: uno literal se mueve en luminosidad hasta
	 * 3:1 sobre ellas en cada tema (también el que se deriva de un `primary` literal); otro valor se escribe tal cual.
	 */
	readonly ring?: string
	readonly radius?: string
	/**
	 * La fuente de la interfaz (`--ui-font-sans`), si la app ya la declara. Una de Google Fonts se pone con
	 * {@link UIOptions.fonts}, que también la sirve.
	 */
	readonly font?: string
	/**
	 * La fuente monoespaciada (`--ui-font-mono`), la del código y los textos técnicos.
	 *
	 * @since 1.18.0
	 */
	readonly fontMono?: string
	readonly controlHeight?: string
	readonly controlWeight?: string
	readonly controlFontSize?: string
	readonly accentSoft?: string
	readonly accentText?: string
	/**
	 * El neutro de la página por tema: `surface` es el fondo (`--ui-color-surface-1`) y `text` el texto
	 * (`--ui-color-surface-12`), de los que se derivan el resto de pasos neutros. Sin esta opción, `surface` y `text`
	 * escriben un único valor para los dos temas.
	 *
	 * @since 1.18.0
	 * @example
	 * ```ts
	 * ui: { tokens: { page: { light: { surface: '#f8fafc', text: '#0f172a' }, dark: { surface: '#0f172a', text: '#f1f5f9' } } } }
	 * ```
	 */
	readonly page?: UIPageTokens
}

/**
 * El fondo y el texto de la página en un tema; véase {@link UITokens.page}.
 *
 * @since 1.18.0
 */
export interface UIPageNeutral {
	/** Fondo de la página (`--ui-color-surface-1`). */
	readonly surface?: string
	/** Texto de la página (`--ui-color-surface-12`). */
	readonly text?: string
}

/**
 * El neutro de la página en cada tema; véase {@link UITokens.page}.
 *
 * @since 1.18.0
 */
export interface UIPageTokens {
	readonly light?: UIPageNeutral
	readonly dark?: UIPageNeutral
}

/**
 * Las fuentes de la aplicación: el nombre de un paquete de [Fontsource](https://fontsource.org), que tiene las de Google
 * Fonts, instalado en ella. El módulo la declara, la sirve desde la propia web y precarga el alfabeto principal de `sans`.
 *
 * `@fontsource-variable/*` trae todos los pesos en un archivo por alfabeto; de `@fontsource/*` se declaran los pesos que
 * usa UI (400, 500, 600 y 700) y la cursiva normal.
 *
 * @since 3.0.0
 * @example
 * ```ts
 * export default defineMeekoConfig({
 * 	modules: ['@meekojs/ui'],
 * 	ui: { fonts: { sans: '@fontsource-variable/open-sans', mono: '@fontsource-variable/jetbrains-mono' } },
 * })
 * ```
 */
export interface UIFonts {
	/** La de la interfaz (`--ui-font-sans`); Geist por defecto. */
	readonly sans?: string
	/** La del código y los textos técnicos (`--ui-font-mono`); Geist Mono por defecto. */
	readonly mono?: string
	/** La de los títulos de marca (`--ui-font-display`); la de la interfaz por defecto. */
	readonly display?: string
}

/** Configuración del módulo UI en `meeko.config.ts`. */
export interface UIOptions {
	readonly tokens?: UITokens
	/**
	 * Fuentes de Fontsource en lugar de Geist y Geist Mono; véase {@link UIFonts}.
	 *
	 * @since 3.0.0
	 */
	readonly fonts?: UIFonts
	readonly defaults?: UIDefaults
	/**
	 * Da estilo a los elementos nativos (`body`, títulos, selección, foco…), en la capa `ui.base`, que cualquier regla
	 * de la aplicación sobrescribe. `true` por defecto; `false` la omite y la aplicación
	 * escribe la suya.
	 */
	readonly base?: boolean
	/**
	 * Idioma de los textos propios de los componentes sin `@meekojs/i18n` (`"es"` por defecto). Con
	 * ese módulo manda el idioma del documento y éste es el respaldo de un idioma sin textos.
	 */
	readonly locale?: string
	/** Textos por idioma: sobrescriben los del paquete (`es`, `en`) o añaden otros idiomas. */
	readonly messages?: Readonly<Record<string, UIMessageOverrides>>
}
