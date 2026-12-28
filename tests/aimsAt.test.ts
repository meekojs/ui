import assert from 'node:assert/strict'
import { test } from 'node:test'

import { aimsAt } from '../src/app/utils/aimsAt.ts'

const rect = (left: number, top: number, right: number, bottom: number) => ({ bottom, left, right, top })

test('knows whether the pointer goes to the menu that is open', () => {
	const beside = rect(200, 0, 400, 300)
	const below = rect(0, 200, 200, 500)
	const cases: [name: string, menu: ReturnType<typeof rect>, from: [number, number], to: [number, number], isAiming: boolean][] = [
		['to its side, straight', beside, [190, 20], [195, 20], true],
		['to its side, down', beside, [150, 20], [175, 120], true],
		['to another option', beside, [150, 20], [150, 280], false],
		['away from it', beside, [150, 20], [120, 20], false],
		['to the left', rect(0, 0, 100, 300), [150, 20], [130, 40], true],
		['to the one below', below, [100, 180], [105, 190], true],
		['away from the one below', below, [100, 180], [100, 150], false],
	]

	for (const [name, menu, [fromX, fromY], [toX, toY], isAiming] of cases) assert.equal(aimsAt(menu, { x: fromX, y: fromY }, { x: toX, y: toY }), isAiming, name)
})
