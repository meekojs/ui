import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/** Columnas de los campos de un grupo. */
export type UIFieldGroupColumns = '1' | '2' | '3'
/** Separación entre los campos de un grupo. */
export type UIFieldGroupGap = 'sm' | 'md' | 'lg'
/** Dónde va la etiqueta de cada campo de un grupo. */
export type UIFieldGroupLayout = 'stacked' | 'horizontal'

/**
 * Snippets de `<UIFieldGroup>`: `default` son los campos; `legend`, una leyenda con contenido propio, y `footer`, la fila
 * final de acciones.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UIFieldGroup columns="2">
 *   <snippet name="legend">Datos de <em>contacto</em></snippet>
 *   <UIField id="name" label="Nombre">…</UIField>
 *   <snippet name="footer"><UIButton type="submit">Enviar</UIButton></snippet>
 * </UIFieldGroup>
 * ```
 */
export interface FieldGroupSnippets {
	/** Los campos del grupo, normalmente `<UIField>`: cada hijo es una celda de la rejilla o, con `divided`, una fila. */
	default?: []
	/** Fila final, por ejemplo una nota legal y el botón de envío. */
	footer?: []
	/** Leyenda con contenido propio; convierte la raíz en un `<fieldset>` y sustituye a la prop `legend`. */
	legend?: []
}

/**
 * Agrupa campos de un formulario (`<UIField>` o filas de ajustes con `<UISwitch>`), les da separación y, con `columns`,
 * dos o tres columnas. No pinta ninguna caja: la pone la `<UICard>` o el panel que lo contiene.
 *
 * Con `legend` (o el snippet) o con `disabled` la raíz es un `<fieldset>`; sin ellos, un `<div>` de maquetación.
 * `disabled` desactiva todos los controles sin pasarlo a cada uno, también con `useForm`
 * (`bind:disabled="form.pending.value"`). `divided` convierte los hijos en filas separadas por una línea, para el
 * cuerpo de una `<UICard>`. En pantallas estrechas hay una columna y la etiqueta va encima.
 *
 * **Accesibilidad.** La `<legend>` nombra el grupo, también oculta con `hideLegend`, y en un `<fieldset>` la
 * descripción se enlaza con `aria-describedby`. Un grupo sin leyenda no tiene nombre.
 *
 * @since 1.16.0
 * @example
 * ```html
 * <UIFieldGroup legend="Datos de contacto" description="Los campos con asterisco son obligatorios." columns="2">
 *   <UIField id="name" label="Nombre" required>
 *     <snippet name="default" params="id, describedBy">
 *       <UIInput name="name" bind:id="id" bind:describedBy="describedBy" required />
 *     </snippet>
 *   </UIField>
 *   <snippet name="footer"><UIButton type="submit" color="primary">Enviar</UIButton></snippet>
 * </UIFieldGroup>
 * ```
 */
export type UIFieldGroupProps = Omit<ElementAttributes<'fieldset'>, 'class' | 'disabled'> &
	UIPartProps<
		'base' | 'legend' | 'description' | 'items' | 'footer',
		{
			/** Título del grupo; convierte la raíz en un `<fieldset>` con su `<legend>`. El snippet `legend` lo sustituye. */
			legend?: string
			/** Texto de ayuda bajo la leyenda; en un `<fieldset>` se enlaza con `aria-describedby`. */
			description?: string
			/** Oculta visualmente la leyenda; sigue nombrando el grupo para las tecnologías de apoyo; `false` por defecto. */
			hideLegend?: boolean
			/**
			 * Dónde va la etiqueta de cada `<UIField>`: encima del control (`stacked`, por defecto) o a su lado desde `sm`
			 * (`horizontal`), para una página de ajustes; se combina con `divided`. En pantallas estrechas va siempre encima.
			 *
			 * @since 2.1.0
			 */
			layout?: UIFieldGroupLayout
			/** Separación entre la cabecera, los campos y el pie: `sm`, `md` o `lg`; `"md"` por defecto. */
			gap?: UIFieldGroupGap
			/**
			 * Filas de ajustes: el grupo anula el relleno del cuerpo de la `<UICard>` que lo contiene para llegar a sus
			 * bordes, y cada hijo pasa a ser una fila con ese mismo relleno (`--card-padding`) y una línea entre filas. Úsalo
			 * como cuerpo de una card con relleno (no `padding="none"`), normalmente con la leyenda oculta o sin ella.
			 */
			divided?: boolean
			/** Desactiva todos los controles del grupo: la raíz pasa a ser un `<fieldset disabled>`, con o sin leyenda. */
			disabled?: boolean
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	> & {
		/**
		 * Columnas de la rejilla de campos: `1`, `2` (desde 40rem) o `3` (dos desde 40rem y tres desde 64rem); para que
		 * un hijo ocupe dos, dale `grid-column: span 2` desde 40rem. Acepta número o cadena, como `columns` de
		 * `<UIDescriptionList>`; `"1"` por defecto, y siempre con `layout="horizontal"`.
		 *
		 * @since 2.2.0 Acepta también el número.
		 */
		columns?: UIFieldGroupColumns | 1 | 2 | 3
	}
