// The shards of the browser tests run on separate machines: a file that none of them picks is never tested, and
// nothing else would notice.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { assignShards, browserTestFiles, parseShard, readWeights, updatedWeights } from '../scripts/browser-tests.mjs'

const script = fileURLToPath(new URL('../scripts/browser-tests.mjs', import.meta.url))

for (const total of [1, 5]) {
	test(`${total} shard(s) list every browser test file exactly once`, () => {
		const listed = Array.from({ length: total }, (_, index) => {
			const result = spawnSync(process.execPath, [script, `${index + 1}/${total}`, '--list'], { encoding: 'utf8', timeout: 30_000 })
			assert.equal(result.status, 0, result.stderr)
			return result.stdout.split('\n').filter(Boolean)
		})
		assert.deepEqual(listed.flat().sort(), browserTestFiles())
	})
}

test('the heaviest files are spread so that every shard carries a similar load', () => {
	const weights = { a: 60, b: 40, c: 40, d: 20, e: 20 }
	assert.deepEqual(
		assignShards(Object.keys(weights), weights, 3).map((files) => files.reduce((sum, file) => sum + weights[file], 0)),
		[60, 60, 60],
	)
})

test('a file without a weight counts as the median and the order of the files does not change the result', () => {
	const weights = { a: 90, b: 10, c: 50 }
	const shards = assignShards(['new', 'c', 'b', 'a'], weights, 2)
	assert.deepEqual(shards, [
		['a', 'b'],
		['c', 'new'],
	])
	assert.deepEqual(assignShards(['a', 'b', 'c', 'new'], weights, 2), shards)
})

test('the files that stay together land in one shard, and the rest balance around them', () => {
	const weights = { a: 60, b: 40, c: 40, d: 20, e: 20 }
	assert.deepEqual(assignShards(Object.keys(weights), weights, 2, ['d', 'e', 'c']), [
		['c', 'd', 'e'],
		['a', 'b'],
	])
})

test('a single shard needs Firefox and WebKit', () => {
	const needed = [1, 2, 3, 4].map((index) => {
		const result = spawnSync(process.execPath, [script, `${index}/4`, '--browsers'], { encoding: 'utf8', timeout: 30_000 })
		assert.equal(result.status, 0, result.stderr)
		return result.stdout.trim()
	})
	assert.deepEqual(needed.sort(), ['chromium', 'chromium', 'chromium', 'chromium firefox webkit'])
})

test('more shards than files leaves the extra shards empty', () => {
	assert.deepEqual(assignShards(['a'], { a: 1 }, 3), [['a'], [], []])
})

for (const value of ['0/3', '4/3', '1/0', 'bad', undefined]) {
	test(`the shard ${value} is rejected`, () => {
		assert.throws(() => parseShard(value), /index\/total/)
	})
}

test('every weight is that of a test that exists', () => {
	const gone = Object.keys(readWeights()).filter((file) => !existsSync(new URL(file, import.meta.url)))
	assert.deepEqual(gone, [])
})

test('the weights are the mean of the durations of the runs, keep what was not observed and drop what no longer exists', () => {
	assert.deepEqual(updatedWeights({ a: 10, b: 20, gone: 5 }, [{ a: 30, c: 0.2 }, { a: 50 }], ['a', 'b', 'c']), { a: 40, b: 20, c: 1 })
})

test('the script is also the reporter that writes the seconds of each file', async (context) => {
	const root = await mkdtemp(join(tmpdir(), 'ui-durations-'))
	context.after(() => rm(root, { recursive: true, force: true }))
	await writeFile(join(root, 'one.e2e.mjs'), "import test from 'node:test'\ntest('wait', () => new Promise((done) => setTimeout(done, 250)))\n")
	const reporter = new URL('../scripts/browser-tests.mjs', import.meta.url).href
	// The browser tests run with `node --test`, whatever runs this one.
	const result = spawnSync('node', ['--test', `--test-reporter=${reporter}`, '--test-reporter-destination=durations.json', 'one.e2e.mjs'], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined }, timeout: 30_000 })
	assert.equal(result.status, 0, result.stdout + result.stderr)
	const durations = JSON.parse(await readFile(join(root, 'durations.json'), 'utf8'))
	assert.deepEqual(Object.keys(durations), ['one.e2e.mjs'])
	assert.ok(durations['one.e2e.mjs'] >= 0.2)
})
