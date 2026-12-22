import type { Control, Values } from './controls'
import type { PresetValue } from './presets'

const block = (source: string, tag: 'script' | 'template'): string => new RegExp(`<${tag}[^>]*>\\n([\\s\\S]*)\\n</${tag}>`).exec(source)?.[1] ?? ''

/** Removes the indentation that every line shares. */
function dedent(text: string): string {
	const lines = text.split('\n')
	const shared = Math.min(...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length))
	return lines.map((line) => line.slice(shared)).join('\n')
}

/** A value as a literal of TypeScript that fits in a template attribute between double quotes. */
const literal = (value: PresetValue): string => (typeof value === 'string' ? `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n').replaceAll('"', '&quot;')}'` : String(value))

/** A prop written the way a `.meeko` template takes it. */
function attribute(name: string, value: PresetValue): string {
	if (value === true) return name
	if (typeof value !== 'string') return `bind:${name}="${value}"`
	return value.includes('"') ? `bind:${name}="${literal(value)}"` : `${name}="${value}"`
}

/** What a demo reads of its values by hand: `props.values.diff ?? patch` or the whole `props.values`. */
function inlineValues(text: string, attributes: ReadonlyArray<readonly [string, PresetValue]>): string {
	const values = new Map(attributes)
	return text
		.replace(/props\.values\.(\w+) \?\? (\w+)/g, (_, name: string, fallback: string) => {
			const value = values.get(name)
			return value === undefined ? fallback : literal(value)
		})
		.replace(/(?<!bind=")props\.values\b(?!\.)/g, `{ ${attributes.map(([name, value]) => `${name}: ${literal(value)}`).join(', ')} }`)
}

/**
 * The code of a combination: the demo itself without what only the playground needs (its props and its event log),
 * with the values of the controls written as attributes where the demo spreads them.
 */
export function demoCode(source: string, controls: readonly Control[], values: Values, models: Values): string {
	/** Classes of the demo's own layout, which it joins with the ones of the control. */
	const ownClass = /bind:class="`([^`$]*) \$\{props\.values\.class \?\? ''\}`"/g
	const joinsClass = new RegExp(ownClass.source).test(source)

	const attributes = controls.flatMap((control) => {
		if (joinsClass && control.name === 'class') return []
		const value = control.model ? undefined : values[control.name]
		if (value === undefined || String(value) === control.componentDefault) return []
		return [[control.name, value] as const]
	})
	const written = attributes.map(([name, value]) => attribute(name, value))

	const script = block(source, 'script')
		.split('\n')
		.filter((line) => !/defineProps|useDemo\(\)/.test(line))
		.join('\n')
		.replace(/demo\.model(?:<(.+?)>)?\('(\w+)', (.+?)\)$/gm, (_, type: string | undefined, name: string, initial: string) => {
			const value = models[name]
			return `signal${type ? `<${type}>` : ''}(${value === undefined ? initial : JSON.stringify(value).replaceAll('"', "'")})`
		})
		.replaceAll('demo.log(', 'console.log(')
		.replace(/\n{3,}/g, '\n\n')

	const template = block(source, 'template')
		.replace(/\s+on:[\w:-]+="[^"]*demo\.log[^"]*"/g, '')
		.replace(/(\n?)([ \t]*)bind="props\.values"/g, (match: string, newline: string, indent: string) => {
			if (written.length === 0) return ''
			return newline ? written.map((text) => `\n${indent}${text}`).join('') : `${indent}${written.join(' ')}`
		})
		.replace(ownClass, (_, own: string) => attribute('class', [own, values.class].filter(Boolean).join(' ')))
		// A tag left without attributes goes back to one line.
		.replace(/<(\w+)\n[ \t]*>/g, '<$1>')

	const sections = [script.trim() ? `<script lang="ts">\n\t${dedent(script).trim().replaceAll('\n', '\n\t')}\n</script>` : '', `<template>\n\t${dedent(template).trim().replaceAll('\n', '\n\t')}\n</template>`]
	const code = sections
		.filter(Boolean)
		.join('\n\n')
		.replace(/\n[ \t]+\n/g, '\n\n')
	return inlineValues(code, attributes)
}
