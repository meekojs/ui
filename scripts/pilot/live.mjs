// Pilot (not for main): the card of both dev servers (main on 4180, this branch on 4190), hydrated and with its real sheets.
/* global document, getComputedStyle -- used inside the functions that run in the browser */
import { launchChromium } from '../../tests/helpers/browser.mjs'
const browser = await launchChromium()
const looks = ['', '?variant=solid&color=primary', '?variant=soft&color=danger', '?variant=outline', '?variant=glass&color=info', '?density=compact&radius=xl&elevation=lg', '?title=Hola&description=Texto']
let elements = 0
for (const theme of ['light', 'dark'])
	for (const look of looks) {
		const seen = []
		for (const port of [4180, 4190]) {
			const page = await browser.newPage({ viewport: { width: 900, height: 600 }, colorScheme: theme })
			const errors = []
			page.on('pageerror', (e) => errors.push(e.message))
			page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
			await page.goto(`http://localhost:${port}/stage/card${look}`, { waitUntil: 'load' })
			await page.waitForTimeout(700)
			const styles = await page.evaluate((theme) => {
				document.documentElement.dataset.theme = theme
				const card = document.querySelector('main section, section')
				return [card, ...card.querySelectorAll('*')].map((e) => {
					const s = getComputedStyle(e)
					return [e.tagName, ...['display', 'padding', 'margin', 'color', 'backgroundColor', 'borderColor', 'borderRadius', 'fontSize', 'fontWeight', 'lineHeight', 'gap', 'width', 'height'].map((k) => s[k])].join('|')
				})
			}, theme)
			seen.push(styles)
			if (port === 4190 && theme === 'light' && look.includes('solid')) await page.screenshot({ path: '.meeko/pilot/solid.png' })
			if (errors.length) console.log(port, look, errors)
			await page.close()
		}
		elements += seen[0].length
		const different = seen[0].filter((line, i) => line !== seen[1][i])
		console.log(
			theme,
			look || '(base)',
			seen[0].length === seen[1].length && !different.length
				? 'igual'
				: `DISTINTO\n   ${different.slice(0, 2).join('\n   ')}\n   ${seen[1]
						.filter((l, i) => l !== seen[0][i])
						.slice(0, 2)
						.join('\n   ')}`,
		)
	}
console.log(elements, 'elementos')
await browser.close()
