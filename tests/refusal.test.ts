import { ClientError } from '@meekojs/meeko/framework'
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isRefusal } from '../src/app/utils/refusal.ts'

test('only a 4xx with the code of the app is a refusal, and everything else is a failure', () => {
	const cases: [failure: unknown, expected: boolean][] = [
		[new ClientError('SUPPLY_IN_USE', 409), true],
		[new ClientError('NOT_FOUND', 404), true],
		[new ClientError('FORBIDDEN', 403), true],
		// A proxy or a wrong address answered, not the app.
		[new ClientError('HTTP_ERROR', 404), false],
		[new ClientError('INTERNAL_ERROR', 500), false],
		[new ClientError('UNAVAILABLE', 503), false],
		[new ClientError('INVALID_RESPONSE', 200), false],
		[new TypeError('Failed to fetch'), false],
		[new Error('409'), false],
		[{ code: 'SUPPLY_IN_USE', status: 409 }, false],
		[undefined, false],
	]

	for (const [failure, expected] of cases) assert.equal(isRefusal(failure), expected, String((failure as Error | undefined)?.message))
})
