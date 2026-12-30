import type { ComponentMetadata } from '../generate/metadata.ts'

import { readText } from '../generate/files.ts'
import { pieces } from './pieces.ts'

/*
 * tokens.json: the values of the sheets, with those of each scheme on their own, and what each one is for. A color of the
 * sheet without its line here fails.
 */

interface Themed {
	readonly light: string
	readonly dark: string
}

interface Token<Value = string> {
	readonly name: string
	readonly value: Value
	readonly usage: string
}

export interface FontFace {
	readonly family: string
	readonly file: string
	readonly weight: string
	readonly style: string
	readonly unicodeRange?: string
}

const colorUsage: Readonly<Record<string, string>> = {
	'color-bg-level-0': 'La página: `body`, y lo que es parte de ella con `variant="page"` (barras y laterales).',
	'color-bg-level-1': 'Lo que está sobre la página: cards, campos, botones y modales (`variant="default"`).',
	'color-border': 'Cualquier línea: `border` en una pieza y las separaciones de `divide`. Es un velo decorativo; no llega a 3:1 a propósito.',
	'color-border-strong': 'La línea de lo que está vacío hasta que se rellena, como un campo. En claro y en oscuro queda por debajo de 3:1 (valor del origen); sube con `prefers-contrast: more`.',
	'color-fill': 'Una forma sin texto: el sitio de lo que va a llegar, o de lo que aún no está lleno. Derivado: `color-text` al 12 %.',
	'color-scrollbar': 'La barra de desplazamiento. Derivado: `color-text` al 25 %.',
	'color-text': 'El texto, los iconos y el anillo del foco, sobre `color-bg-level-0` y `color-bg-level-1`.',
	'color-text-muted': 'Lo secundario: descripciones, ayudas y pestañas sin elegir. Se lee sobre `color-bg-level-0` y `color-bg-level-1`.',
	'color-danger': 'Estado: error, o algo que no se puede deshacer. Se lee como texto sobre los dos fondos.',
	'color-info': 'Estado: en curso o informativo. Se lee como texto sobre los dos fondos.',
	'color-success': 'Estado: terminado o correcto. Se lee como texto sobre los dos fondos.',
	'color-warning': 'Estado: pide atención. Se lee como texto sobre los dos fondos.',
	'color-danger-fill': 'El relleno de un botón `danger` con `inverted`, igual en los dos temas: encima va blanco.',
	'color-series-1': 'Primera serie de una gráfica. Se usan en orden, como forma (3:1 sobre los dos fondos) y no como texto, y no son colores de estado.',
	'color-series-2': 'Segunda serie de una gráfica.',
	'color-series-3': 'Tercera serie de una gráfica.',
	'color-series-4': 'Cuarta serie de una gráfica.',
	'color-series-5': 'Quinta serie de una gráfica.',
	'color-series-6': 'Sexta serie de una gráfica.',
	'color-backdrop': 'Lo que oscurece la página detrás de un modal o de un panel lateral.',
}

const sheet = (name: string): string => {
	const text = readText(`src/app/styles/${name}.css`)
	if (text === undefined) throw new Error(`src/app/styles/${name}.css does not exist`)
	return text
}

/** The custom properties of `:root` in a sheet of tokens, without those of a media query or a brand. */
const rootTokens = (name: string): ReadonlyMap<string, string> => {
	const [root = ''] = sheet(`tokens/${name}`).split(/@media|data-brand/)
	return new Map([...root.matchAll(/^\t\t--([\w-]+): (.*);$/gm)].map(([, token, value]) => [token!, value!]))
}

const valueOf = (tokens: ReadonlyMap<string, string>, name: string): string => {
	const value = tokens.get(name)
	if (value === undefined) throw new Error(`--${name} is no longer in src/app/styles/tokens`)
	return value
}

const LIGHT_DARK = /light-dark\((rgb\([^)]*\)|#\w+), (rgb\([^)]*\)|#\w+)\)/g

const themed = (value: string): Themed => ({ light: value.replaceAll(LIGHT_DARK, '$1'), dark: value.replaceAll(LIGHT_DARK, '$2') })

/** A part of an opaque color, as `color-mix()` with `transparent` gives it. */
const veil = (hex: string, percentage: number): string => `rgb(${[1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)).join(' ')} / ${percentage / 100})`

export const colorTokens = (): Array<Token<Themed>> => {
	const tokens = rootTokens('color')
	const text = themed(valueOf(tokens, 'color-text'))
	const names = [...tokens.keys()].filter((name) => name.startsWith('color-'))
	const [silent, gone] = [names.filter((name) => !colorUsage[name]), Object.keys(colorUsage).filter((name) => !tokens.has(name))]
	if (silent.length || gone.length) throw new Error(`Bring colorUsage up to date in scripts/design-system/tokens.ts. Without a line: ${silent.join(', ') || 'none'}. Gone: ${gone.join(', ') || 'none'}`)
	return names.map((name) => {
		const value = valueOf(tokens, name)
		const mix = /^color-mix\(in srgb, var\(--color-text\) (\d+)%, transparent\)$/.exec(value)
		return { name, value: mix ? { light: veil(text.light, Number(mix[1])), dark: veil(text.dark, Number(mix[1])) } : themed(value), usage: colorUsage[name]! }
	})
}

/** The font of the package, by its files. */
export const fontFaces = (): FontFace[] =>
	[...sheet('fonts').matchAll(/@font-face \{([\s\S]*?)\n\}/g)].map(([, body = '']) => {
		const file = /fonts\/([\w.-]+\.woff2)/.exec(body)?.[1]
		if (!file) throw new Error('A @font-face of src/app/styles/fonts.css has no file')
		const unicodeRange = /unicode-range: ([^;]+);/.exec(body)?.[1]
		return { family: 'Geist Variable', file: `fonts/${file}`, weight: '100 900', style: 'normal', ...(unicodeRange && { unicodeRange }) }
	})

/** Where they come from. */
export interface Origin {
	readonly version: string
	readonly commit: string
	readonly date: string
}

export const designTokens = ({ commit, date }: Pick<Origin, 'commit' | 'date'>) => {
	const [shape, type] = [rootTokens('shape'), rootTokens('typography')]
	const size = (name: string, usage: string): Token => ({ name, value: valueOf(shape, name).replace('var(--size-control)', valueOf(shape, 'size-control')), usage })
	/** A named space, as a length: what it reads is not in the file. */
	const space = (name: string, usage: string): Token => {
		const steps = /^(?:var\(--space-|calc\(var\(--spacing\) \* )(\d+)\)$/.exec(valueOf(shape, name))?.[1]
		if (!steps) throw new Error(`--${name} is no longer a multiple of --spacing`)
		return { name, value: `${Number(steps) * Number.parseFloat(valueOf(shape, 'spacing'))}rem`, usage }
	}
	const family = (name: string): string => valueOf(type, name).replaceAll("'", '"')
	const title = (name: string, lineHeight: number, sample: string, usage: string) => ({ name, fontSize: valueOf(type, name), lineHeight, fontWeight: 600, letterSpacing: '-0.02em', sample, usage })
	const text = (name: string, source: string, sample: string, usage: string) => ({ name, fontSize: valueOf(type, source), lineHeight: 1.5, fontWeight: 400, sample, usage })
	return {
		name: 'Meeko UI',
		version: 1,
		color: {
			themes: [
				{ id: 'light', name: 'Claro' },
				{ id: 'dark', name: 'Oscuro' },
			],
			tokens: colorTokens(),
		},
		type: {
			fonts: fontFaces(),
			families: { sans: family('font-sans'), mono: family('font-mono') },
			groups: [
				{
					name: 'Títulos',
					family: 'sans',
					styles: [
						title('text-page', 1.15, 'Pedidos', 'El título de una página: UIPageHeader con headingLevel 1.'),
						title('text-section', 1.15, 'Pendientes de enviar', 'El título de una sección: UIPageHeader con headingLevel 2 o más.'),
						title('text-figure', 1.3, '12.400 €', 'Una cifra sola, como en UIStat.'),
					],
				},
				{
					name: 'Texto',
					family: 'sans',
					styles: [
						text('text-lg', 'text-lg', 'Todo lo que se ha vendido, con su estado y su factura.', 'El texto de la página. A 500 y con -0.01em, el título de una UICard.'),
						text('text-md', 'text-md', 'Se ve en la dirección de la página.', 'El texto de las piezas: botones y etiquetas (a 500), tablas, menús y ayudas.'),
						text('text-input', 'text-md', 'mi-proyecto', 'Donde se escribe. En el origen es var(--text-md) con ratón y max(16px, 1rem) con el dedo.'),
					],
				},
			],
		},
		spacing: {
			tokens: [
				size('spacing', 'La unidad: todo espacio es un múltiplo suyo.'),
				space('space-section', 'Entre las partes de una página. En un teléfono, 2rem.'),
				space('space-card', 'Entre el borde de una card o de un diálogo y lo que tiene. En un teléfono, 1rem.'),
				space('space-stack', 'Entre los bloques de una misma parte, uno sobre otro.'),
				space('space-row', 'Encima y debajo de cada fila de una lista.'),
				space('space-inline', 'Entre lo que va uno al lado de otro, como dos botones.'),
				...[...shape.keys()].filter((name) => /^space-\d+$/.test(name)).map((name) => space(name, `${name.slice('space-'.length)} × spacing, donde ninguno de los de arriba encaja.`)),
			],
		},
		radius: { tokens: [size('radius-md', 'Un control: botones, campos y opciones.'), size('radius-lg', 'Una card, un modal y una lista que flota.'), size('radius-full', 'Un círculo o una píldora: rounded en UIButton.')] },
		shadow: { tokens: [{ name: 'shadow-floating', value: themed(valueOf(rootTokens('color'), 'shadow-floating')), usage: 'Lo que flota sin fondo oscuro detrás: listas, menús, popovers y avisos.' }] },
		size: {
			tokens: [
				size('size-control', 'El alto de todo lo que se pulsa. Con el dedo (pointer: coarse) pasa a 44px.'),
				size('size-control-small', 'size="sm": se dibuja menor, pero se pulsa en la misma zona.'),
				size('size-bar', 'El alto de una barra de arriba y de la cabecera del menú lateral. En el origen depende de size-control.'),
				size('size-floating', 'Lo más que mide una lista que flota, para que siempre quepa encima o debajo.'),
				size('page-width', 'El ancho máximo del contenido de una página.'),
				size('page-side', 'El espacio a los lados de una página.'),
			],
		},
		opacity: { tokens: [size('opacity-disabled', 'Lo que no se puede usar.')] },
		meta: {
			source: 'github',
			repo: 'meekojs/ui',
			ref: `main@${commit}`,
			package: '.',
			paths: { tokens: ['src/app/styles/tokens'], fonts: ['src/app/styles/fonts'], docs: ['DESIGN.md', 'api.json', 'playground/app/pages'] },
			components: Object.fromEntries(Object.keys(pieces).map((name) => [name, `src/app/components/${name}.meeko`])),
			synced: date,
		},
	}
}

/** The name of each group of pieces, as it is read. */
export const groupNames: Readonly<Record<ComponentMetadata['group'], string>> = { content: 'Contenido', form: 'Formularios', navigation: 'Navegación', overlay: 'Superpuestos', chat: 'Chat' }
