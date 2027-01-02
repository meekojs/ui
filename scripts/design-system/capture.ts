import type { Browser, Page } from 'playwright-core'

import type { Piece, PieceSection } from './pieces.ts'

/* What a piece looks like: the HTML that it has in its page of the playground, once it is alive. */

export interface CapturedSection {
	readonly id: string
	readonly title: string
	readonly description: string
	readonly html: string
}

export interface Capture {
	readonly sections: readonly CapturedSection[]
	/** The rules of the playground that its examples use, which are not in the sheet of the package. */
	readonly css: readonly string[]
	/** How the menu at the side is, which a page keeps in its root. */
	readonly sidebar?: string
	/** What shows the icon of each theme. */
	readonly themeStyle: string
}

/** What waits for an animation or for what a form checks. */
const SETTLE = 450
/** What a key or a list needs to answer. */
const PRESSED = 200
/** What lasts at least this long is something that loads, not an animation. */
const SHORTEST_LOADING = 1000

/** The day of the calendars, always the same: without a change in the sources, the files do not change. */
const TODAY = new Date('2026-12-29T12:00:00-04:00')

const sectionOf = (section: PieceSection | string): PieceSection => (typeof section === 'string' ? { id: section } : section)

/** It runs in the page, so it can only use what it is given. */
function readSections({ ids, isWhole }: { ids: readonly string[]; isWhole: boolean }): { css: string[]; sections: CapturedSection[] } {
	const css = new Set<string>()

	/** Its HTML with what the visitor sees, which its attributes do not say, and without what only Meeko uses. */
	const snapshot = (root: Element): string => {
		const copy = root.cloneNode(true) as Element
		const copies = [copy, ...copy.querySelectorAll('*')]
		for (const [place, source] of [root, ...root.querySelectorAll('*')].entries()) {
			const element = copies[place]!
			if (source instanceof HTMLInputElement) {
				if (['checkbox', 'radio'].includes(source.type)) {
					element.toggleAttribute('checked', source.checked)
					if (source.indeterminate) element.setAttribute('data-was-indeterminate', '')
				} else if (source.type !== 'file') element.setAttribute('value', source.value)
			}
			if (source instanceof HTMLTextAreaElement) element.textContent = source.value
			for (const { name } of [...element.attributes]) if (/^data-(?:meeko(?:-h|-hydrated)?|opened)$/.test(name)) element.removeAttribute(name)
			// Whether they fit was decided with the width of the playground, and the card has another one.
			if (source.matches('.ui-navbar-links')) element.removeAttribute('inert')
			if (!source.matches(':popover-open, dialog[open]') || source.matches('.ui-toasts')) continue
			// Shown open without being it, or it would take the focus of who reads the card.
			element.setAttribute('open', '')
			for (const focused of element.querySelectorAll('[autofocus]')) {
				focused.removeAttribute('autofocus')
				focused.setAttribute('data-ds-autofocus', '')
			}
			if (source.localName === 'dialog') continue
			element.removeAttribute('popover')
			element.setAttribute('data-ds-open', source.id)
		}
		const comments = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT)
		const found: Node[] = []
		while (comments.nextNode()) found.push(comments.currentNode)
		for (const comment of found) comment.parentNode?.removeChild(comment)
		return copy.outerHTML
	}

	const collect = (rules: CSSRuleList, elements: readonly Element[], isOfPage: boolean): void => {
		for (const rule of rules) {
			if (rule instanceof CSSLayerBlockRule && rule.name === 'lab') collect(rule.cssRules, elements, true)
			if (!(rule instanceof CSSStyleRule) || rule.selectorText.startsWith('.ui-section')) continue
			if ((isOfPage || /data-meeko-s-|\.lab-/.test(rule.selectorText)) && elements.some((element) => element.matches(rule.selectorText))) css.add(rule.cssText)
		}
	}

	const sections = ids.map((id) => {
		const root = document.getElementById(id)
		if (!root) throw new Error(`There is no section "${id}" in ${location.pathname}`)
		const section = root.closest('.ui-section') ?? root
		for (const sheet of document.styleSheets) collect(sheet.cssRules, [section, ...section.querySelectorAll('*')], false)
		const title = section.querySelector('h1, h2')
		const header = [...section.children].find((child) => child.contains(title))
		return {
			id,
			title: title?.textContent.trim() ?? '',
			description: header?.querySelector('p')?.textContent.trim() ?? '',
			html: isWhole
				? snapshot(section)
				: [...section.children]
						.filter((child) => child !== header)
						.map(snapshot)
						.join('\n'),
		}
	})
	return { css: [...css], sections }
}

/** It runs in the page. A card has none of the files of the playground: its photos go inside, once those that fail have done so. */
async function embedPhotos(ids: readonly string[]): Promise<void> {
	const photos = () => ids.flatMap((id) => [...(document.getElementById(id)?.closest('.ui-section')?.querySelectorAll('img') ?? [])])
	for (const photo of photos()) photo.loading = 'eager'
	await Promise.allSettled(photos().map((photo) => photo.decode()))
	// What takes the place of one that failed is painted after its error.
	await new Promise((painted) => requestAnimationFrame(() => setTimeout(painted)))
	await Promise.all(
		photos().map(async (photo) => {
			const file = await (await fetch(photo.src)).blob()
			const reader = new FileReader()
			await new Promise((read) => {
				reader.addEventListener('load', read)
				reader.readAsDataURL(file)
			})
			photo.src = String(reader.result)
		}),
	)
}

/** It runs in the page. What loads for a moment stays so: with other pages at work, that moment can be over before it is read. */
function holdLoading(shortest: number): void {
	const start = window.setTimeout.bind(window)
	window.setTimeout = ((run: () => void, delay = 0) => (delay < shortest ? start(run, delay) : 0)) as typeof window.setTimeout
}

/** The options of a list are not in the page until it has been opened once. */
const drawLists = async (page: Page, id: string): Promise<void> => {
	for (const box of await page.locator(`#${id} [popovertarget][aria-haspopup]:not([disabled])`).all()) {
		await box.click()
		await page.waitForTimeout(PRESSED)
		await page.keyboard.press('Escape')
		await page.waitForTimeout(PRESSED)
	}
}

export async function capturePiece(browser: Browser, origin: string, name: string, piece: Piece): Promise<Capture> {
	const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, colorScheme: 'light', locale: 'es' })
	const errors: string[] = []
	page.on('pageerror', ({ message }) => errors.push(message))
	await page.clock.setFixedTime(TODAY)
	const load = async (): Promise<void> => {
		await page.goto(`${origin}/${piece.page}`, { waitUntil: 'networkidle' })
		await page.waitForTimeout(SETTLE)
	}
	const css = new Set<string>()
	const found = new Map<string, CapturedSection>()
	const read = async (...ids: string[]): Promise<void> => {
		await page.evaluate(embedPhotos, ids)
		const result = await page.evaluate(readSections, { ids, isWhole: piece.isSection === true })
		for (const rule of result.css) css.add(rule)
		for (const section of result.sections) found.set(section.id, section)
	}

	const sections = piece.sections.map(sectionOf)
	const still = sections.filter(({ press }) => !press).map(({ id }) => id)
	await load()
	if (piece.hasLists) for (const id of still) await drawLists(page, id)
	// Out of the way, or something would be painted as pointed at.
	await page.mouse.move(2, 2)
	await read(...still)
	// Each one on its own page: opening one closes the others.
	for (const { id, isBrief, keys = [], press } of sections) {
		if (!press) continue
		await load()
		if (isBrief) await page.evaluate(holdLoading, SHORTEST_LOADING)
		await page.locator(`#${id} ${press}`).first().click()
		for (const key of keys) {
			await page.waitForTimeout(PRESSED)
			await page.keyboard.press(key)
		}
		await page.mouse.move(2, 2)
		await (isBrief ? page.locator(`#${id} [aria-busy=true]`).first().waitFor() : page.waitForTimeout(SETTLE))
		await read(id)
	}

	const root = await page.evaluate(() => ({
		sidebar: document.documentElement.dataset.sidebar,
		themeStyle: [...document.head.querySelectorAll('style')]
			.map((style) => style.textContent)
			.filter((text) => text.includes('data-meeko-theme-icon'))
			.join(''),
	}))
	await page.close()
	if (errors.length) throw new Error(`The page of ${name} fails: ${errors.join(' | ')}`)
	return { sections: sections.map(({ id }) => found.get(id)!), css: [...css], ...root }
}
