import type { ApiComponent, PackageApi } from '../generate/api.ts'
import type { Capture } from './capture.ts'
import type { Piece } from './pieces.ts'
import type { Origin } from './tokens.ts'

import { readText } from '../generate/files.ts'
import { pieces } from './pieces.ts'
import { groupNames } from './tokens.ts'

/* What is read in the design system: its overview, the guide of each piece, the list of all of them and their types. */

const cell = (text = ''): string => text.replaceAll('|', String.raw`\|`).replaceAll('\n', ' ')

const code = (text?: string): string => (text === undefined ? '' : `\`${cell(text)}\``)

const table = (head: readonly string[], rows: ReadonlyArray<readonly string[]>): string => [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |\n`).join('')

const list = (lines: readonly string[]): string => `${lines.map((line) => `- ${line}`).join('\n')}\n`

export function pieceGuide({ example, notes, rules, summary }: Piece, api: ApiComponent, { sections }: Capture): string {
	const members = (label: string, { length }: readonly unknown[], items: ReadonlyArray<{ name: string; description?: string; params: readonly string[] }>): string[] =>
		length
			? [
					`## ${label}s\n\n${table(
						[label, 'Recibe', 'Descripción'],
						items.map(({ description, name, params }) => [code(name), params.map(code).join(', '), cell(description)]),
					)}`,
				]
			: []
	const described = sections.filter(({ description }) => description)
	return [
		`${summary}\n`,
		`## Reglas\n\n${list(rules)}`,
		`## Ejemplo\n\n\`\`\`html\n${example}\n\`\`\`\n`,
		...(described.length ? [`## Lo que enseña la vista previa\n\n${notes ? `${notes}\n\n` : ''}${list(described.map(({ description, title }) => `**${title}.** ${description}`))}`] : []),
		`## Props\n\n${api.attributes ? 'Admite además los atributos de su elemento de HTML. ' : ''}Las descripciones son las de \`api.json\`, en inglés.\n\n${table(
			['Prop', 'Tipo', 'Por defecto', 'Descripción'],
			api.props.map((prop) => [`${code(prop.name)}${prop.required ? ' (obligatoria)' : ''}`, code(prop.type), code(prop.default), cell(prop.description)]),
		)}`,
		...(api.models.length
			? [
					`## Modelos\n\n${table(
						['Modelo', 'Tipo'],
						api.models.map(({ name, type }) => [code(name), code(type)]),
					)}`,
				]
			: []),
		...members('Snippet', api.snippets, api.snippets),
		...members('Evento', api.events, api.events),
		`## Clases públicas\n\n${
			api.classes
				? table(
						['Parte', 'Clase'],
						Object.entries(api.classes).map(([part, name]) => [code(part), code(`.${name}`)]),
					)
				: 'No tiene.\n'
		}`,
		...(api.notes ? [`## Notas de la API\n\n${api.notes}\n`] : []),
		`Desde la versión ${api.since}.\n`,
	].join('\n')
}

export function overview({ components }: PackageApi, { commit, version }: Origin): string {
	const values: Readonly<Record<string, string>> = { version, commit, count: String(Object.keys(components).length), cards: String(Object.keys(pieces).length) }
	return readText('scripts/design-system/overview.md')!.replaceAll(/\{(\w+)\}/g, (_, name: string) => {
		const value = values[name]
		if (value === undefined) throw new Error(`overview.md asks for {${name}}, which has no value`)
		return value
	})
}

export function inventory({ components, version }: PackageApi): string {
	const all = Object.entries(components)
	const parts = Object.entries(groupNames).map(([group, title]) => {
		const rows = all.filter(([, api]) => api.group === group).map(([name, { summary }]) => [pieces[name] ? `**${name}**` : name, cell(summary)])
		return `## ${title}\n\n${table(['Pieza', 'Qué es'], rows)}`
	})
	return `# Inventario de piezas\n\nLas ${all.length} piezas de \`@meekojs/ui\` ${version}. Antes de crear una, búscala aquí. En **negrita**, las que tienen ficha en Componentes. Los resúmenes son los de \`api.json\`, en inglés.\n\n${parts.join('\n')}`
}

/** The props of the pieces, with the types of the package that they name. */
export function propTypes({ components, version }: PackageApi): string {
	const comment = (text: string): string => (text ? `\t/** ${text} */\n` : '')
	const interfaces = Object.keys(pieces).map((name) => {
		const { props, summary } = components[name]!
		const lines = props.map((prop) => `${comment([prop.description, prop.default && `@default ${prop.default}`].filter(Boolean).join(' '))}\t${prop.name}${prop.required ? '' : '?'}: ${prop.type}\n`)
		return `/** ${summary}. */\nexport interface ${name}Props {\n${lines.join('')}}`
	})
	const declared = new Map([...readText('src/app/types/ui.ts')!.matchAll(/((?:\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n)?export (?:type|interface) (\w+)[\s\S]*?)(?=\n\n(?:\/\*\*|export )|\s*$)/g)].map(([, text, name]) => [name!, text!.trim()]))
	const needed = new Set<string>()
	const need = (text: string): void => {
		for (const [name, declaration] of declared) {
			if (needed.has(name) || !new RegExp(String.raw`\b${name}\b`).test(text)) continue
			needed.add(name)
			need(declaration)
		}
	}
	need(interfaces.join('\n'))
	return [`// Generated from api.json of @meekojs/ui ${version}. The pieces are .meeko files: these are their props, not those of a React component.`, ...interfaces, ...[...declared].filter(([name]) => needed.has(name)).map(([, text]) => text)].join('\n\n') + '\n'
}
