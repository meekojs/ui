// What <UIAttachment> works out from a file: its kind (the icon), the label of its type, its size in the language of the
// document, the progress of its upload and the two parts of a name that is cut in the middle.
/** The kinds of file that have an icon of their own. */
export type AttachmentKind = 'archive' | 'audio' | 'code' | 'file' | 'image' | 'sheet' | 'text' | 'video'

const extensions: Readonly<Record<string, AttachmentKind>> = {
	'7z': 'archive',
	bz2: 'archive',
	csv: 'sheet',
	gz: 'archive',
	json: 'code',
	ods: 'sheet',
	rar: 'archive',
	tar: 'archive',
	tsv: 'sheet',
	xls: 'sheet',
	xlsx: 'sheet',
	zip: 'archive',
}

const codeSubtypes = new Set(['html', 'javascript', 'json', 'markdown', 'typescript', 'x-sh', 'xml', 'yaml'])

/** The extension of a name, in lower case and without the dot; empty if it has none (`.env` and `README` have none). */
export function attachmentExtension(name: string): string {
	const dot = name.lastIndexOf('.')
	return dot <= 0 || dot === name.length - 1 ? '' : name.slice(dot + 1).toLowerCase()
}

/** The kind of a file, from its MIME type or, without a useful one, from the extension of its name. */
export function attachmentKind(type: string | undefined, name: string): AttachmentKind {
	const [group = '', subtype = ''] = (type ?? '').toLowerCase().split(';')[0]!.trim().split('/')
	if (group === 'image' || group === 'audio' || group === 'video') return group
	if (group === 'text') return codeSubtypes.has(subtype) ? 'code' : subtype === 'csv' ? 'sheet' : 'text'
	if (group === 'application') {
		if (codeSubtypes.has(subtype) || subtype.endsWith('+json') || subtype.endsWith('+xml')) return 'code'
		if (/zip|tar|gzip|compressed|x-rar|x-7z/.test(subtype)) return 'archive'
		if (/spreadsheet|excel|csv/.test(subtype)) return 'sheet'
		if (subtype === 'pdf' || /word|document|presentation|powerpoint|rtf/.test(subtype)) return 'text'
	}
	const extension = attachmentExtension(name)
	if (/^(?:avif|gif|jpe?g|png|svg|webp)$/.test(extension)) return 'image'
	if (/^(?:flac|m4a|mp3|ogg|wav)$/.test(extension)) return 'audio'
	if (/^(?:avi|mkv|mov|mp4|webm)$/.test(extension)) return 'video'
	if (/^(?:css|html|js|jsx|md|sh|ts|tsx|xml|ya?ml)$/.test(extension)) return 'code'
	if (/^(?:docx?|pdf|pptx?|rtf|txt)$/.test(extension)) return 'text'
	return extensions[extension] ?? 'file'
}

/** What the end of a name must be to count as its extension: up to five letters or digits, with a letter among them. */
const extensionPattern = /^(?=\d*[a-z])[a-z0-9]{1,5}$/i

/** The label of the type of a file: its extension in capitals (`PDF`) or, without one, the subtype of its MIME type. */
export function attachmentTypeLabel(type: string | undefined, name: string): string | undefined {
	const extension = attachmentExtension(name)
	// A real extension has a letter (`7z`, `mp4`): the `2` of `informe v1.2` is not one.
	if (extensionPattern.test(extension)) return extension.toUpperCase()
	const subtype = (type ?? '').split(';')[0]!.split('/')[1]?.replace(/^x-/, '').split('+')[0]
	return subtype ? subtype.toUpperCase() : undefined
}

const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const

/** A number of bytes as the language of the document writes it: `1,2 MB`, `842 kB`, `3.4 MB`. Units of 1024 bytes. */
export function formatFileSize(bytes: number, locale: string): string {
	let value = Number.isFinite(bytes) ? Math.max(0, bytes) : 0
	let index = 0
	while (value >= 1024 && index < units.length - 1) {
		value /= 1024
		index += 1
	}
	return new Intl.NumberFormat(locale, { style: 'unit', unit: units[index]!, unitDisplay: 'short', maximumFractionDigits: index > 0 && value < 10 ? 1 : 0 }).format(value)
}

/** The progress of an upload as a fraction between 0 and 1, or `undefined` if it is unknown. */
export function attachmentProgress(progress: number | undefined): number | undefined {
	return progress === undefined || !Number.isFinite(progress) ? undefined : Math.min(1, Math.max(0, progress))
}

/** A fraction as a percentage in the language of the document: `45 %`. */
export function formatProgress(progress: number, locale: string): string {
	return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(progress)
}

/**
 * A name in two parts for cutting it in the middle with CSS: the head shrinks with an ellipsis and the tail, the extension
 * and a few letters before it, always shows. A short name is all head.
 */
export function splitFileName(name: string, tail = 8): { readonly head: string; readonly tail: string } {
	// By characters, not by code units: an emoji is not cut in two.
	const characters = Array.from(name)
	if (characters.length <= tail + 4) return { head: name, tail: '' }
	const extension = attachmentExtension(name)
	const keep = Math.max(tail, extension === '' ? 0 : extension.length + 1 + 3)
	return { head: characters.slice(0, characters.length - keep).join(''), tail: characters.slice(characters.length - keep).join('') }
}

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The focusable that keeps the place that another one had counting from the end of its row: the remove button is the last of
 * its actions, so the neighbour of a removed attachment gets focus on its own remove button. The first one if there are fewer.
 */
export function focusableFromEnd<Item>(focusables: readonly Item[], fromEnd: number): Item | undefined {
	return focusables.at(Math.max(-focusables.length, -1 - fromEnd))
}

/**
 * What `<UIAttachmentGroup>` runs so that removing an attachment does not drop the keyboard focus on the `<body>`: it
 * remembers the item of the list that has focus and, when that item leaves the list while focus is lost, it gives focus to the
 * same place in the next item or, without one, the previous, or, without either, the list itself. `track` goes in `focusin`
 * and `release` in `focusout` (with `relatedTarget`) of the list; `destroy` frees the observer.
 */
export function createFocusKeeper() {
	let observer: MutationObserver | undefined
	let item: Element | undefined
	let next: Element | null = null
	let previous: Element | null = null
	let fromEnd = 0
	let timer: ReturnType<typeof setTimeout> | undefined

	function restore(list: HTMLElement): void {
		if (!item || item.isConnected || !list.isConnected) return
		item = undefined
		// Focus went somewhere on its own, or somebody already moved it.
		if (document.activeElement && document.activeElement !== document.body) return
		const neighbour = [next, previous].find((candidate) => candidate?.isConnected && candidate.parentElement === list)
		const target = neighbour && focusableFromEnd([...neighbour.querySelectorAll<HTMLElement>(focusableSelector)], fromEnd)
		if (target) target.focus()
		else {
			list.tabIndex = -1
			list.focus()
		}
	}

	return {
		track(list: HTMLElement, target: EventTarget | null): void {
			let child = target instanceof Element ? target : null
			while (child && child.parentElement !== list) child = child.parentElement
			if (!child) return
			item = child
			next = child.nextElementSibling
			previous = child.previousElementSibling
			const focusables = [...child.querySelectorAll(focusableSelector)]
			fromEnd = Math.max(0, focusables.length - 1 - focusables.indexOf(target as Element))
			observer ??= new MutationObserver(() => restore(list))
			observer.observe(list, { childList: true })
		},
		release(target: EventTarget | null, related: EventTarget | null): void {
			// Focus that goes to another element is tracked by its own `focusin`.
			if (related) return
			// Focus that goes nowhere either is the reader leaving or the element being removed, and the removal is over by
			// the time a timer runs, so an element still in the page means that the reader left.
			clearTimeout(timer)
			timer = setTimeout(() => {
				if (target instanceof Element && target.isConnected) item = undefined
			})
		},
		destroy(): void {
			observer?.disconnect()
			observer = undefined
			clearTimeout(timer)
			item = undefined
		},
	}
}
