import type { Browser } from 'playwright-core'

import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

import type { Piece } from './pieces.ts'
import type { Measures } from './preview.ts'
import type { FontFace } from './tokens.ts'

/* The cards in a browser, as the design system shows them: how much each one takes, and whether something is wrong. */

/** The least that the page of a design system gives to a card. */
const NARROW = 690
export const WIDE = 960

export const schemes = ['light', 'dark'] as const

const faceRule = ({ family, file, unicodeRange, weight }: FontFace): string => `@font-face{font-family:"${family}";src:url("/${file}");font-weight:${weight};${unicodeRange ? `unicode-range:${unicodeRange}` : ''}}`

/** Serves the files of `folder`, and gives each card its scheme and the sheets that the design system would. */
export async function serveCards(folder: string, faces: readonly FontFace[]): Promise<{ close: () => void; origin: string }> {
	const server = createServer((request, response) => {
		const { pathname, searchParams } = new URL(request.url ?? '/', 'http://localhost')
		try {
			const body = readFileSync(`${folder}${pathname}`)
			if (!pathname.endsWith('.html')) return response.setHeader('content-type', pathname.endsWith('.css') ? 'text/css' : 'font/woff2').end(body)
			const head = `<link rel="icon" href="data:,"><style>${faces.map(faceRule).join('')}</style><link rel="stylesheet" href="/components/bundle.css">`
			response.setHeader('content-type', 'text/html').end(
				body
					.toString()
					.replace('<html lang="es">', `<html lang="es" data-theme="${searchParams.get('theme')}">`)
					.replace('<head>', `<head>${head}`),
			)
		} catch {
			response.writeHead(404).end()
		}
	})
	await new Promise<void>((ready) => {
		server.listen(0, '127.0.0.1', ready)
	})
	const address = server.address()
	if (!address || typeof address === 'string') throw new Error('The server of the cards has no port')
	return { close: () => server.close(), origin: `http://127.0.0.1:${address.port}` }
}

/** In each scheme, with the system in the other one: the card has to follow `data-theme`. With `shots`, a picture of each. */
export async function measureCard(browser: Browser, origin: string, name: string, piece: Piece, shots?: string): Promise<Measures> {
	const width = piece.isWide ? WIDE : NARROW
	const measured = await Promise.all(
		schemes.map(async (scheme) => {
			const page = await browser.newPage({ viewport: { width, height: 1600 }, colorScheme: scheme === 'light' ? 'dark' : 'light' })
			const errors: string[] = []
			page.on('pageerror', ({ message }) => errors.push(message))
			page.on('console', (message) => {
				if (message.type() === 'error') errors.push(message.text())
			})
			await page.goto(`${origin}/components/${name}/preview.html?theme=${scheme}`, { waitUntil: 'networkidle' })
			const result = await page.evaluate(() => ({
				height: Math.ceil(document.body.getBoundingClientRect().height),
				overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
				rooms: Object.fromEntries(
					[...document.querySelectorAll('.ds-example')].flatMap((example) => {
						const open = [...example.querySelectorAll<HTMLElement>('[data-ds-open]')]
						return open.length ? [[open[0]!.dataset.dsOpen!, Math.ceil(Math.max(...open.map((element) => element.getBoundingClientRect().bottom)) - example.getBoundingClientRect().top)]] : []
					}),
				) as Record<string, number>,
			}))
			if (shots) await page.screenshot({ path: `${shots}/${name}-${scheme}.png`, fullPage: true })
			await page.close()
			if (result.overflow > 0) errors.push(`it is ${result.overflow}px wider than its card`)
			if (errors.length) throw new Error(`The card of ${name} fails in ${scheme}: ${errors.join(' | ')}`)
			return result
		}),
	)
	return measured[0]!
}
