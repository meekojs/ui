// Writes the files of the design system from the sources and the built playground: the tokens, the sheet, the types and a
// card for each piece of pieces.ts, with the HTML that it has in its page. They go to .meeko/design-system/project, which
// is not committed, and next to it, in shots, how each card looks in both schemes.
//
//   bun run design-system                 builds the playground and writes everything
//   bun run design-system UIMenu UIStat   writes only those cards, and what all of them share
import type { ChildProcess } from 'node:child_process'
import type { Browser } from 'playwright-core'

import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname } from 'node:path'
import { chromium } from 'playwright-core'

import type { PackageApi } from '../generate/api.ts'

import { readJson, root } from '../generate/files.ts'
import { bundleCss } from './bundle.ts'
import { capturePiece } from './capture.ts'
import { inventory, overview, pieceGuide, propTypes } from './guides.ts'
import { measureCard, serveCards } from './measure.ts'
import { pieces } from './pieces.ts'
import { previewOf } from './preview.ts'
import { designTokens, groupNames } from './tokens.ts'

/** What the page of a design system takes for a preview. */
const PREVIEW_LIMIT = 256 * 1024

const folder = `${root}/.meeko/design-system`
const project = `${folder}/project`
const shots = `${folder}/shots`

const asked = process.argv.slice(2)
const unknown = asked.filter((name) => !pieces[name])
if (unknown.length) {
	console.error(`${unknown.join(', ')}: no such card. Those in scripts/design-system/pieces.ts are ${Object.keys(pieces).join(', ')}`)
	process.exit(1)
}

const write = (path: string, text: string): void => {
	mkdirSync(dirname(`${project}/${path}`), { recursive: true })
	writeFileSync(`${project}/${path}`, text)
}

const freePort = (): Promise<number> =>
	new Promise((done) => {
		const listener = createServer().listen(0, () => {
			const address = listener.address()
			listener.close(() => done(typeof address === 'object' && address ? address.port : 0))
		})
	})

const startPlayground = async (): Promise<{ origin: string; server: ChildProcess }> => {
	const port = await freePort()
	const server = spawn(process.execPath, ['.meeko/output/bun/index.js'], { cwd: `${root}/playground`, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true })
	await new Promise((ready, fail) => {
		server.stdout.once('data', ready)
		server.once('exit', () => fail(new Error('The playground did not start: build it first')))
	})
	return { origin: `http://localhost:${port}`, server }
}

const openBrowser = async (): Promise<Browser> => {
	const executablePath = process.env.MEEKO_CHROME_PATH
	try {
		return await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
	} catch (error) {
		console.error(`The cards need a browser: install Chrome, or say in MEEKO_CHROME_PATH where there is a Chromium.\n${error instanceof Error ? error.message : error}`)
		process.exit(1)
	}
}

const git = (...args: string[]): string => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

const api = readJson<PackageApi>('api.json')
const origin = { version: api.version, commit: git('rev-parse', '--short', 'HEAD'), date: git('log', '-1', '--format=%cs') }
const chosen = Object.entries(pieces).filter(([name]) => !asked.length || asked.includes(name))

// Before anything else: without a browser there are no cards, and those of the last time stay as they were.
const browser = await openBrowser()

if (!asked.length) rmSync(folder, { force: true, recursive: true })
mkdirSync(shots, { recursive: true })

const tokens = designTokens(origin)
write('tokens.json', JSON.stringify(tokens, null, '\t'))
write('components/bundle.css', bundleCss(api.version))
write('components/index.d.ts', propTypes(api))
write('README.md', overview(api, origin))
write('inventario.md', inventory(api))
mkdirSync(`${project}/fonts`, { recursive: true })
for (const file of [...tokens.type.fonts.map((face) => face.file), 'fonts/Geist-OFL.txt']) copyFileSync(`${root}/src/app/styles/${file}`, `${project}/${file}`)

const writeCards = async (browser: Browser, playground: string, cards: string): Promise<void> => {
	await Promise.all(
		chosen.map(async ([name, piece]) => {
			const component = api.components[name]!
			const capture = await capturePiece(browser, playground, name, piece)
			write(`components/${name}/README.md`, pieceGuide(piece, component, capture))
			const path = `components/${name}/preview.html`
			const group = groupNames[component.group]
			// What floats takes no room: its example is given it first, and then the card is measured.
			write(path, previewOf(name, piece, group, capture))
			const { rooms } = await measureCard(browser, cards, name, piece)
			write(path, previewOf(name, piece, group, capture, { height: 400, rooms }))
			const { height } = await measureCard(browser, cards, name, piece, shots)
			const preview = previewOf(name, piece, group, capture, { height, rooms })
			if (Buffer.byteLength(preview) > PREVIEW_LIMIT) throw new Error(`The card of ${name} takes ${Buffer.byteLength(preview)} bytes, and a preview at most ${PREVIEW_LIMIT}: take a section away`)
			write(path, preview)
		}),
	)
}

let playground: Awaited<ReturnType<typeof startPlayground>> | undefined
let cards: Awaited<ReturnType<typeof serveCards>> | undefined
try {
	playground = await startPlayground()
	cards = await serveCards(project, tokens.type.fonts)
	await writeCards(browser, playground.origin, cards.origin)
} finally {
	await browser.close()
	cards?.close()
	playground?.server.kill()
}
console.log(`${chosen.length} cards of @meekojs/ui ${origin.version} (${origin.commit}) in .meeko/design-system`)
