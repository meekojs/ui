// Runs the browser tests (tests/*.e2e.mjs), or one shard of them, spread by how long each file takes.
//
//   node scripts/browser-tests.mjs <index>/<total> [--list | --browsers] [--concurrency <n>] [--durations <file>]
//   node scripts/browser-tests.mjs --update-weights <durations.json…>
//
//   --list            only prints the files of the shard.
//   --browsers        only prints the Playwright browsers that the shard needs.
//   --concurrency     how many files run at once; 1 by default.
//   --durations       writes the seconds that each file took.
//   --update-weights  writes browser-test-weights.json with the mean of the durations of one or more runs.
//
// `node --test-shard` spreads by alphabetical position, so a shard can take twice as long as another. Here each file
// weighs the seconds it took and goes to the least loaded shard, the heaviest first. A file without a weight counts as
// the median, so a new test does not need one. The files that also open Firefox and WebKit stay together, so only one
// shard has to install them.
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const weightsFile = new URL('browser-test-weights.json', import.meta.url)
/** The weight of a file when none has one. */
const fallbackWeight = 30

/** The files of the browser tests, in order. */
export function browserTestFiles() {
	return readdirSync(new URL('../tests/', import.meta.url))
		.filter((file) => file.endsWith('.e2e.mjs'))
		.sort()
}

/** The files that open Firefox and WebKit besides Chromium: they import their launchers from playwright-core. */
export function multiBrowserFiles() {
	return browserTestFiles().filter((file) => /import \{[^}]*\bfirefox\b[^}]*\} from 'playwright-core'/.test(readFileSync(new URL(`../tests/${file}`, import.meta.url), 'utf8')))
}

export const readWeights = () => JSON.parse(readFileSync(weightsFile, 'utf8'))

function median(values) {
	if (values.length === 0) return fallbackWeight
	const sorted = [...values].sort((a, b) => a - b)
	const middle = Math.floor(sorted.length / 2)
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * Spreads the files in `total` shards of a similar load, the same way on every machine: each file is in one of them,
 * and those of `together`, all in the same one.
 */
export function assignShards(files, weights, total, together = []) {
	const unknown = median(files.flatMap((file) => weights[file] ?? []))
	const weightOf = (group) => group.reduce((sum, file) => sum + (weights[file] ?? unknown), 0)
	const groups = [together, ...files.filter((file) => !together.includes(file)).map((file) => [file])].filter((group) => group.length)
	const shards = Array.from({ length: total }, () => ({ files: [], load: 0 }))
	for (const group of groups.sort((a, b) => weightOf(b) - weightOf(a) || a[0].localeCompare(b[0]))) {
		const lightest = shards.reduce((best, shard) => (shard.load < best.load ? shard : best))
		lightest.files.push(...group)
		lightest.load += weightOf(group)
	}
	return shards.map((shard) => shard.files.sort())
}

/** Reads `index/total`, with 1 <= index <= total. */
export function parseShard(value) {
	const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value ?? '')
	if (!match || Number(match[1]) > Number(match[2])) throw new Error('The shard must have the form index/total, with 1 <= index <= total')
	return { index: Number(match[1]), total: Number(match[2]) }
}

/** The mean of what the runs observed for each file, in whole seconds. What none observed keeps its weight, and a file that is gone leaves. */
export function updatedWeights(current, reports, files) {
	return Object.fromEntries(
		files.flatMap((file) => {
			const observed = reports.flatMap((report) => report[file] ?? [])
			const weight = observed.length ? Math.max(1, Math.round(observed.reduce((sum, value) => sum + value, 0) / observed.length)) : current[file]
			return weight === undefined ? [] : [[file, weight]]
		}),
	)
}

/** The reporter of `node --test` behind `--durations`: the seconds of the top-level tests of each file, as JSON. */
export default async function* durationsReporter(source) {
	const seconds = {}
	for await (const { type, data } of source) {
		if ((type !== 'test:pass' && type !== 'test:fail') || data.nesting !== 0 || !data.file) continue
		const file = basename(data.file)
		seconds[file] = (seconds[file] ?? 0) + (data.details?.duration_ms ?? 0) / 1000
	}
	yield `${JSON.stringify(seconds, Object.keys(seconds).sort(), '\t')}\n`
}

function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: { browsers: { type: 'boolean' }, concurrency: { type: 'string', default: '1' }, durations: { type: 'string' }, list: { type: 'boolean' }, 'update-weights': { type: 'boolean' } },
	})
	if (values['update-weights']) {
		if (!positionals.length) throw new Error('--update-weights needs the durations of at least one run')
		const reports = positionals.map((file) => JSON.parse(readFileSync(file, 'utf8')))
		writeFileSync(weightsFile, `${JSON.stringify(updatedWeights(readWeights(), reports, browserTestFiles()), null, '\t')}\n`)
		return
	}
	const { index, total } = parseShard(positionals[0])
	const multiBrowser = multiBrowserFiles()
	const files = assignShards(browserTestFiles(), readWeights(), total, multiBrowser)[index - 1]
	if (values.list) return console.log(files.join('\n'))
	if (values.browsers) return console.log(files.some((file) => multiBrowser.includes(file)) ? 'chromium firefox webkit' : 'chromium')
	// Without files, `node --test` would look for its own in the whole repository.
	if (!files.length) return
	const reporters = values.durations ? ['--test-reporter=spec', '--test-reporter-destination=stdout', `--test-reporter=${import.meta.url}`, `--test-reporter-destination=${values.durations}`] : []
	const result = spawnSync(process.execPath, ['--test', `--test-concurrency=${values.concurrency}`, ...reporters, ...files.map((file) => `tests/${file}`)], { cwd: root, stdio: 'inherit' })
	if (result.error) throw result.error
	process.exitCode = result.status ?? 1
}

if (import.meta.main) main()
