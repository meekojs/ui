import assert from 'node:assert/strict'
import { test } from 'node:test'

import { placePopover } from '../src/app/utils/placePopover'

const VIEW = { height: 800, width: 1000 }

const MENU = { height: 200, width: 300 }

/** A button of 100 by 32 at that place. */
const buttonAt = (left: number, top: number) => ({ bottom: top + 32, left, right: left + 100, top })

const cases = [
	['below its button, lined up by the start', buttonAt(400, 300), 'bottom', 'start', { align: 'start', left: 400, side: 'bottom', top: 340 }],
	['lined up by the end', buttonAt(400, 300), 'bottom', 'end', { align: 'end', left: 200, side: 'bottom', top: 340 }],
	['centered', buttonAt(400, 300), 'top', 'center', { align: 'center', left: 300, side: 'top', top: 92 }],
	['above, at the end of the screen', buttonAt(400, 700), 'bottom', 'start', { align: 'start', left: 400, side: 'top', top: 492 }],
	['by its other edge, at the end of the line', buttonAt(880, 300), 'bottom', 'start', { align: 'end', left: 680, side: 'bottom', top: 340 }],
	['beside it', buttonAt(400, 300), 'right', 'start', { align: 'start', left: 508, side: 'right', top: 300 }],
	['on the other side, without room on its own', buttonAt(700, 300), 'right', 'start', { align: 'start', left: 392, side: 'left', top: 300 }],
] as const

for (const [name, button, side, align, expected] of cases) {
	test(`a popover goes ${name}`, () => {
		assert.deepEqual(placePopover(button, MENU, VIEW, { align, side }), expected)
	})
}

test('a submenu that fits on no side goes below its option', () => {
	const place = placePopover(buttonAt(140, 300), MENU, { height: 800, width: 390 }, { align: 'start', side: 'right' })

	assert.deepEqual(place, { align: 'start', left: 82, side: 'bottom', top: 340 })
})

test('one taller than the room there is stays in the screen', () => {
	const place = placePopover(buttonAt(400, 200), { height: 380, width: 300 }, { height: 400, width: 1000 }, { align: 'start', side: 'bottom' })

	assert.deepEqual([place.side, place.top], ['top', 8])
})
