// Pilot (not for main): compares the computed styles of every element of both cards, for every combination of props.
/* global document, getComputedStyle -- used inside the functions that run in the browser */
import { launchChromium } from '../../tests/helpers/browser.mjs'
import { cardCss, classesOf, renderBoth, sheet } from './render.mjs'

const variants = ['surface', 'outline', 'soft', 'subtle', 'solid', 'glass', 'plain']
const colors = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'danger', 'auto']
const text = '<p>Uno</p><p class="x">Dos</p>'
const footer = '<snippet name="footer"><p>Pie</p></snippet>'
const actions = '<snippet name="actions"><button>Ir</button></snippet>'
const table = '<Table rowKey="id" bind:columns="columns" bind:rows="rows" />'
const cases = [
	...variants.flatMap((variant) => colors.map((color) => [`${variant}/${color}`, `<Card title="T" description="D" variant="${variant}" color="${color}">${text}${footer}</Card>`])),
	...variants.flatMap((outer) => variants.map((inner) => [`${outer} > ${inner} auto`, `<Card title="T" variant="${outer}" color="primary"><Card title="I" description="D" variant="${inner}" color="auto">${text}</Card></Card>`])),
	...['none', 'sm', 'md', 'lg'].map((v) => [`padding ${v}`, `<Card title="T" padding="${v}">${text}${footer}</Card>`]),
	...['compact', 'normal', 'comfortable'].map((v) => [`density ${v}`, `<Card title="T" density="${v}">${text}</Card>`]),
	...['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'full'].map((v) => [`radius ${v}`, `<Card title="T" radius="${v}">${text}</Card>`]),
	...['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'].map((v) => [`elevation ${v}`, `<Card title="T" elevation="${v}">${text}</Card>`]),
	...['inline', 'below', 'auto'].flatMap((v) => [600, 320].map((w) => [`actions ${v} ${w}px`, `<div style="width:${w}px"><Card title="Pedidos" description="D" actionsWrap="${v}">${actions}${text}</Card></div>`])),
	...[3, 4, 5, 6].map((v) => [`heading ${v}`, `<Card title="T" bind:headingLevel="${v}">${text}</Card>`]),
	['custom surface', `<Card title="T" description="D" surface="#7c3aed">${text}${footer}</Card>`],
	['header snippet', `<Card><snippet name="header"><h3>H</h3><p>P</p></snippet>${text}</Card>`],
	['no header', `<Card>${text}</Card>`],
	['table alone', `<Card title="T" description="D">${table}</Card>`],
	['table alone, no header', `<Card>${table}</Card>`],
	['table and text', `<Card title="T">${text}${table}</Card>`],
	['prose', `<div class="meeko-ui-prose"><p>a</p><Card title="T" description="D">${text}</Card><p>b</p><Card title="T">${text}</Card></div>`],
	['variables', `<div style="--ui-card-padding:7px;--ui-card-title-size:13px;--ui-card-description-size:11px;--ui-card-header-gap:3px"><Card title="T" description="D">${text}${footer}</Card></div>`],
	// What an app writes on it.
	['class p-2 bg shadow', `<Card title="T" class="bg-red-500 text-blue-500 rounded-none border-4 shadow-lg mt-3 w-40">${text}</Card>`],
	['ui slots', `<Card title="T" description="D" bind:ui="{ header: 'p-1 gap-8', title: 'text-sm font-light', description: 'text-lg text-red-500', body: 'p-1', footer: 'p-9' }">${text}${footer}</Card>`],
	['class ring + elevation', `<Card title="T" elevation="lg" class="ring-2">${text}</Card>`],
	['class tone', `<Card title="T" variant="solid" color="primary" class="tone-danger">${text}</Card>`],
	['class tone, earlier in the sheet', `<Card title="T" variant="solid" color="danger" class="tone-primary">${text}</Card>`],
	['class ui-surface-raised', `<Card title="T" class="ui-surface-raised">${text}</Card>`],
	['class p-0 on the root', `<Card title="T" class="[--card-padding:3px] hover:bg-red-500 border-none">${text}</Card>`],
	['class text-sm', `<Card title="T" class="text-sm">${text}</Card>`],
]
const template = cases.map(([name, html], index) => `<div data-case="${index}" data-name="${name.replace('>', 'in')}">${html}</div>`).join('')
const script = `const columns = [{ key: 'name', label: 'N' }, { key: 'visits', label: 'V', numeric: true }]\nconst rows = [{ id: 1, name: 'A', visits: 3 }, { id: 2, name: 'B', visits: 5 }]`
const html = await renderBoth(template, { also: ['Table'], script })
const css = await sheet([...new Set([...classesOf(html.tailwind), ...classesOf(html.css)])])

const browser = await launchChromium()
/** The computed style of every element, custom properties and data attributes aside. */
async function measure(content, extra, theme) {
	const page = await browser.newPage({ viewport: { width: 1000, height: 900 } })
	await page.setContent(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style><style>${extra}</style></head><body>${content}</body></html>`)
	const result = await page.evaluate(() => {
		/** Tailwind composes a shadow of five layers, most of them transparent. */
		const visible = (shadow) =>
			shadow
				.split(/, (?=rgb|okl|color)/)
				.filter((layer) => layer !== 'rgba(0, 0, 0, 0) 0px 0px 0px 0px')
				.join(', ') || 'none'
		return [...document.querySelectorAll('[data-case]')].map((box) =>
			[box, ...box.querySelectorAll('*')].map((element) => {
				const style = getComputedStyle(element)
				const box = element.getBoundingClientRect()
				return { tag: element.tagName, styles: Object.fromEntries([...style].filter((name) => !name.startsWith('--')).map((name) => [name, name === 'box-shadow' ? visible(style.getPropertyValue(name)) : style.getPropertyValue(name)])), size: [box.width, box.height].map((n) => Math.round(n * 100) / 100).join('x') }
			}),
		)
	})
	await page.close()
	return result
}
let elements = 0
const failed = new Map()
for (const theme of ['light', 'dark']) {
	const [before, after] = await Promise.all([measure(html.tailwind, '', theme), measure(html.css, cardCss, theme)])
	before.forEach((list, index) => {
		if (list.length !== after[index].length) throw new Error(`${cases[index][0]}: other elements`)
		list.forEach((element, position) => {
			elements++
			const other = after[index][position]
			// Sizes follow from the rest: report the cause.
			const diff = Object.keys(element.styles).filter((name) => element.styles[name] !== other.styles[name] && !/^(width|height|inline-size|block-size|perspective-origin|transform-origin)$/.test(name))
			if (diff.length || element.size !== other.size) {
				const key = cases[index][0]
				if (!failed.has(key)) failed.set(key, new Set())
				failed.get(key).add(
					`${theme} ${element.tag}#${position} ${element.size === other.size ? '' : element.size + ' -> ' + other.size + ' '}${diff
						.slice(0, 6)
						.map((name) => `${name}: ${element.styles[name].slice(0, 60)} -> ${other.styles[name].slice(0, 60)}`)
						.join('; ')}`,
				)
			}
		})
	})
}
await browser.close()
console.log(`${cases.length} cases, ${elements} elements in 2 themes; ${failed.size} cases differ`)
for (const [name, list] of failed) console.log(`\n${name}\n  ${[...list].slice(0, 4).join('\n  ')}`)
