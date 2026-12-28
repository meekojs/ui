import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createRemoteSearch, type RemoteSearchState } from '../src/app/utils/remoteSearch.ts'

const tick = () => new Promise((resolve) => setImmediate(resolve))

/** A search whose answers and whose wait are given by hand. */
const setup = (minLength = 0) => {
	const asked: { query: string; reject: (error: Error) => void; resolve: (options: string[] | { more: boolean; options: string[] }) => void; signal: AbortSignal }[] = []
	const states: RemoteSearchState<string>[] = []
	const timers = new Set<() => void>()
	const remote = createRemoteSearch<string>({
		minLength,
		onChange: (state) => states.push(state),
		schedule: (run) => {
			timers.add(run)
			return () => timers.delete(run)
		},
		search: (query, signal) => new Promise((resolve, reject) => asked.push({ query, reject, resolve, signal })),
	})
	/** The wait after the last letter is over. */
	const wait = () => {
		for (const run of timers) run()
		timers.clear()
	}
	const last = () => states.at(-1)
	return { asked, last, remote, wait }
}

test('asks once, for what is written after the last letter', () => {
	const { asked, remote, wait } = setup()
	for (const text of ['a', 'an', ' ana ']) remote.write(text)
	wait()

	assert.deepEqual(
		asked.map(({ query }) => query),
		['ana'],
	)
})

test('cancels the previous request and never shows its answer', async () => {
	const { asked, last, remote, wait } = setup()
	remote.write('an')
	wait()
	remote.write('ana')
	wait()
	asked[1]?.resolve(['Ana'])
	await tick()
	asked[0]?.resolve(['Andrés'])
	await tick()

	assert.equal(asked[0]?.signal.aborted, true)
	assert.deepEqual(last(), { more: false, options: ['Ana'], status: 'done' })
})

test('keeps the previous answer while it asks, and does not ask it again', async () => {
	const { asked, last, remote, wait } = setup()
	remote.write('an')
	wait()
	asked[0]?.resolve({ more: true, options: ['Ana'] })
	await tick()
	remote.write('ana')

	assert.deepEqual(last(), { more: false, options: ['Ana'], status: 'loading' })

	remote.write('an')
	wait()

	assert.deepEqual(last(), { more: true, options: ['Ana'], status: 'done' })
	assert.equal(asked.length, 1)
})

test('does not ask for an empty text or a text that is too short', () => {
	const cases: [text: string, status: string, options: string[] | undefined][] = [
		['', 'idle', undefined],
		['   ', 'idle', undefined],
		['an', 'short', []],
		['ana', 'loading', undefined],
	]

	for (const [text, status, options] of cases) {
		const { asked, last, remote } = setup(3)
		remote.write(text)

		assert.deepEqual(last(), { more: false, options, status }, `«${text}»`)
		assert.equal(asked.length, 0)
	}
})

test('says that it failed, and asks again when it is retried', async () => {
	const { asked, last, remote, wait } = setup()
	remote.write('ana')
	wait()
	asked[0]?.reject(new Error('offline'))
	await tick()

	assert.deepEqual(last(), { more: false, options: [], status: 'error' })

	remote.retry()
	asked[1]?.resolve(['Ana'])
	await tick()

	assert.deepEqual(last(), { more: false, options: ['Ana'], status: 'done' })
})

test('a reset cancels what was waiting and what was asked', async () => {
	const { asked, last, remote, wait } = setup()
	remote.write('an')
	wait()
	remote.write('ana')
	remote.reset()
	wait()
	asked[0]?.resolve(['Andrés'])
	await tick()

	assert.equal(asked.length, 1)
	assert.deepEqual(last(), { more: false, options: undefined, status: 'idle' })
})
