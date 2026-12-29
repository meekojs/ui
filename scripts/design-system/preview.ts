import type { Capture } from './capture.ts'
import type { Piece } from './pieces.ts'

/*
 * The card of a piece: a page with the HTML that it had in the playground. How it looks comes from bundle.css, which the
 * design system gives to every card; here is only how the examples are laid out, and what makes it answer without Meeko.
 */

/** What is measured in a browser once the card exists, and written in it the second time. */
export interface Measures {
	readonly height: number
	/** How tall the example of something that floats has to be, by its id: it takes no room by itself. */
	readonly rooms: Readonly<Record<string, number>>
}

/** These run in the card, so each one can only use what is in it. */
function start(): void {
	document.addEventListener('click', (event) => {
		if ((event.target as Element).closest('a[href]')) event.preventDefault()
	})
	document.addEventListener('submit', (event) => event.preventDefault())
	for (const input of document.querySelectorAll<HTMLInputElement>('[data-was-indeterminate]')) input.indeterminate = true
	// The hour that is chosen, in sight.
	for (const option of document.querySelectorAll<HTMLElement>('[data-ds-open] [role=listbox] [aria-selected=true]')) {
		let list = option.parentElement
		while (list && list.scrollHeight <= list.clientHeight) list = list.parentElement
		if (list?.closest('[data-ds-open]')) list.scrollTop += option.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - option.offsetHeight) / 2
	}
}

/** The button of what is shown open makes it a real popover again, before the browser opens it. */
function reviveOnClick(): void {
	document.addEventListener(
		'click',
		(event) => {
			const id = (event.target as Element).closest('[popovertarget]')?.getAttribute('popovertarget')
			const popover = id && document.getElementById(id)
			if (!popover || !popover.hasAttribute('data-ds-open')) return
			for (const element of [popover, ...popover.querySelectorAll('[data-ds-open]')]) {
				element.removeAttribute('data-ds-open')
				element.removeAttribute('open')
				element.setAttribute('popover', 'auto')
				for (const focused of element.querySelectorAll('[data-ds-autofocus]')) {
					focused.removeAttribute('data-ds-autofocus')
					focused.setAttribute('autofocus', '')
				}
			}
		},
		true,
	)
}

/** The button of a dialog opens it as a modal: the one of its frame is closed first, or the browser would ignore it. */
function openAsModal(): void {
	document.addEventListener(
		'click',
		(event) => {
			const button = (event.target as Element).closest('.ds-dialog button')
			const dialog = button?.closest('.ds-dialog')?.querySelector('dialog')
			if (!button || !dialog || dialog.contains(button)) return
			dialog.removeAttribute('open')
			if (!button.hasAttribute('commandfor')) dialog.showModal()
		},
		true,
	)
}

const LAYOUT = `/* Only the layout of this page. What the piece looks like comes from bundle.css. */
html{scrollbar-gutter:auto}html::before{content:"";position:fixed;inset:0;z-index:-1;background:var(--color-bg-level-0)}
body{min-height:0;padding:24px}
.ds-stack{display:grid;grid-template-columns:minmax(0,1fr);gap:32px}
.ds-example{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}
.ds-caption{color:var(--color-text-muted);font-size:var(--text-md)}`

/** What floats, where its button puts it. */
const FLOATING = `[data-ds-open]{position:fixed;width:fit-content;height:fit-content;z-index:1}
[data-ds-open]>.ui-popover-blocker{display:none}`

/** A dialog that is open without being a modal: one in the middle goes below its button, and one at a side, in a frame. */
const DIALOG = `.ds-dialog>dialog[open]:not(:modal,.ui-drawer){position:static;margin:12px auto 0}
.ds-frame{position:relative;align-content:start;min-height:26rem;padding:20px;border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden}
.ds-frame>dialog[open]:not(:modal){position:absolute;inset-block:0;height:auto}
.ds-frame:has(>.ui-drawer-left[open]:not(:modal))>:not(dialog){justify-self:end}`

const OPEN_DIALOG = /<dialog [^>]*\bopen=""/

const idsOfOpen = (html: string): string[] => [...html.matchAll(/data-ds-open="([^"]+)"/g)].map(([, id]) => id!)

export function previewOf(name: string, piece: Piece, group: string, { css, sections, sidebar, themeStyle }: Capture, measures?: Measures): string {
	const examples = sections.map(({ html, title }) => {
		const classes = ['ds-example', ...(OPEN_DIALOG.test(html) ? ['ds-dialog', ...(html.includes('ui-drawer') ? ['ds-frame'] : [])] : [])]
		const room = measures?.rooms[idsOfOpen(html)[0] ?? '']
		return `<section class="${classes.join(' ')}"${room ? ` style="min-height:${room}px;align-content:start"` : ''}>${piece.isSection ? '' : `<p class="ds-caption">${title}</p>`}\n${html}\n</section>`
	})
	const body = examples.join('\n')
	const floating = idsOfOpen(body)
	// The calendar of a date has its own anchor, the whole box, and not its button.
	const anchors = floating.map((id, place) => `[popovertarget="${id}"]:not(.ui-popover-blocker){anchor-name:--ds-${place}}[data-ds-open="${id}"]:not(:has(>.ui-picker-card)){position-anchor:--ds-${place}}`)
	const hasDialog = OPEN_DIALOG.test(body)
	const styles = [LAYOUT, ...(floating.length ? [FLOATING, ...anchors] : []), ...(hasDialog ? [DIALOG] : []), ...css, ...(body.includes('data-meeko-theme-icon') ? [themeStyle] : [])]
	const scripts = [start, ...(floating.length ? [reviveOnClick] : []), ...(hasDialog ? [openAsModal] : [])].map((script) => `(${script.toString()})();`)
	if (sidebar) scripts.push(`document.documentElement.dataset.sidebar=${JSON.stringify(sidebar)};`)
	const subtitle = piece.summary.replaceAll(/["`<>]/g, '')
	return `<!-- @dsCard group="${group}" height=${measures?.height ?? 400}${piece.isWide ? ' width=960' : ''} subtitle="${subtitle}" -->
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${name}</title>
<style>
${styles.join('\n')}
</style>
</head>
<body>
<div class="ds-stack">
${body}
</div>
<script>
${scripts.join('\n')}
</script>
</body>
</html>
`
}
