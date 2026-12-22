import type { Control, Values } from './controls'
import type { PresetValue } from './presets'

const block = (source: string, tag: 'script' | 'template'): string => new RegExp(`<${tag}[^>]*>\\n([\\s\\S]*)\\n</${tag}>`).exec(source)?.[1] ?? ''

/** Removes the indentation that every line shares. */
function dedent(text: string): string {
	const lines = text.split('\n')
	const shared = Math.min(...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length))
	return lines.map((line) => line.slice(shared)).join('\n')
}

/** A prop written the way a `.meeko` template takes it. */
function attribute(name: string, value: PresetValue): string {
	if (value === true) return name
	if (typeof value !== 'string') return `bind:${name}="${value}"`
	return value.includes('"') ? `bind:${name}="'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('"', '&quot;')}'"` : `${name}="${value}"`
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
		if (value === undefined || String(value) === control.componentDefault?.replace(/^"|"$/g, '')) return []
		return [attribute(control.name, value)]
	})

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
			if (attributes.length === 0) return ''
			return newline ? attributes.map((text) => `\n${indent}${text}`).join('') : `${indent}${attributes.join(' ')}`
		})
		.replace(ownClass, (_, own: string) => `class="${[own, values.class].filter(Boolean).join(' ')}"`)
		// A tag left without attributes goes back to one line.
		.replace(/<(\w+)\n[ \t]*>/g, '<$1>')

	const sections = [script.trim() ? `<script lang="ts">\n\t${dedent(script).trim().replaceAll('\n', '\n\t')}\n</script>` : '', `<template>\n\t${dedent(template).trim().replaceAll('\n', '\n\t')}\n</template>`]
	return sections
		.filter(Boolean)
		.join('\n\n')
		.replace(/\n[ \t]+\n/g, '\n\n')
}
