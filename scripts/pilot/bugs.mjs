// Pilot (not for main): what the card of main does with a class on its title and with the lower headings.
/* global document, getComputedStyle -- used inside the functions that run in the browser */
import { launchChromium } from '../../tests/helpers/browser.mjs'
import { cardCss, classesOf, renderBoth, sheet } from './render.mjs'

const cases = { h2: '', h4: ' bind:headingLevel="4"', h5: ' bind:headingLevel="5"', h6: ' bind:headingLevel="6"', 'ui.title text-3xl font-light': ` bind:ui="{ title: 'text-3xl font-light' }"`, 'ui.title text-red-500': ` bind:ui="{ title: 'text-red-500' }"` }
const html = await renderBoth(
	Object.values(cases)
		.map((props) => `<Card title="T"${props}>x</Card>`)
		.join(''),
)
const css = await sheet(classesOf(html.tailwind + html.css))
const browser = await launchChromium()
for (const [kind, extra] of [
	['tailwind', ''],
	['css', cardCss],
]) {
	const page = await browser.newPage()
	await page.setContent(`<html data-theme="light"><style>${css}</style><style>${extra}</style><body>${html[kind]}</body></html>`)
	const titles = await page.evaluate(() =>
		[...document.querySelectorAll('header > :first-child')].map((e) => {
			const s = getComputedStyle(e)
			return `${s.fontSize} ${s.fontWeight} ${s.color}`
		}),
	)
	console.log(kind)
	Object.keys(cases).forEach((name, i) => console.log('  ' + name.padEnd(30) + titles[i]))
}
await browser.close()
