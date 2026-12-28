import type { UIPopoverAlign, UIPopoverSide } from '../types/ui'
type Box = Pick<DOMRect, 'bottom' | 'left' | 'right' | 'top'>

interface Size {
	height: number
	width: number
}

export interface PopoverPlace {
	align: UIPopoverAlign
	left: number
	side: UIPopoverSide
	top: number
}

/** The space to the button, and what is left before the edge of the screen: `--_gap` and `--_edge` in popover.css. */
const SPACE = 8

const OPPOSITE = { bottom: 'top', center: 'center', end: 'start', left: 'right', right: 'left', start: 'end', top: 'bottom' } as const

export const isBeside = (side: UIPopoverSide) => side === 'left' || side === 'right'

/** Lined up with the button by one edge or by the other, and moved as much as it needs to stay in the screen. */
const alignOn = (start: number, end: number, length: number, room: number, align: UIPopoverAlign) => {
	const places = { center: (start + end - length) / 2, end: end - length, start }
	const fits = (place: number) => place >= SPACE && place + length <= room - SPACE
	const chosen = [align, OPPOSITE[align]].find((candidate) => fits(places[candidate])) ?? align
	return { align: chosen, place: Math.max(SPACE, Math.min(places[chosen], room - SPACE - length)) }
}

/**
 * Where a popover goes, as `position-area` and `position-try-fallbacks` say it in popover.css: on its side of the button
 * or, where it does not fit, on the opposite one, and at last below or above.
 */
export const placePopover = (anchor: Box, size: Size, view: Size, { align, side }: Pick<PopoverPlace, 'align' | 'side'>): PopoverPlace => {
	const starts = { bottom: anchor.bottom + SPACE, left: anchor.left - SPACE - size.width, right: anchor.right + SPACE, top: anchor.top - SPACE - size.height }
	const room = (candidate: UIPopoverSide) => ({ bottom: view.height - anchor.bottom, left: anchor.left, right: view.width - anchor.right, top: anchor.top })[candidate] - 2 * SPACE
	const fits = (candidate: UIPopoverSide) => room(candidate) >= (isBeside(candidate) ? size.width : size.height)
	const roomiest: UIPopoverSide = room('bottom') >= room('top') ? 'bottom' : 'top'

	const candidates: UIPopoverSide[] = [side, OPPOSITE[side], 'bottom', 'top']
	const chosen = candidates.find(fits) ?? roomiest

	if (isBeside(chosen)) {
		const { align: ownAlign, place } = alignOn(anchor.top, anchor.bottom, size.height, view.height, align)
		return { align: ownAlign, left: starts[chosen], side: chosen, top: place }
	}
	const { align: ownAlign, place } = alignOn(anchor.left, anchor.right, size.width, view.width, align)
	// Taller than the room there is, it covers the button before going out of the screen.
	const top = Math.max(SPACE, Math.min(starts[chosen], view.height - SPACE - size.height))
	return { align: ownAlign, left: place, side: chosen, top }
}
