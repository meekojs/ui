import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createTexts } from '../src/app/utils/createTexts.ts'
import { addFiles, fileExtension, formatBytes, matchesAccept, splitFileName, withKeys } from '../src/app/utils/files.ts'

const file = (name: string, { size = 1000, type = 'application/pdf' } = {}) => ({ lastModified: 1, name, size, type }) as File

test('says a size in the unit that reads best', () => {
	const cases: [bytes: number, text: string][] = [
		[0, '0 B'],
		[999, '999 B'],
		[1500, '1,5 KB'],
		[999_960, '1 MB'],
		[10_000_000, '10 MB'],
		[2_340_000_000, '2,3 GB'],
	]

	for (const [bytes, text] of cases) assert.equal(formatBytes(bytes), text)
})

test('keeps the end of a name apart, without breaking a letter', () => {
	const cases: [name: string, parts: [string, string]][] = [
		['a.pdf', ['', 'a.pdf']],
		['acta-de-la-reunion-2026.pdf', ['acta-de-la-reunio', 'n-2026.pdf']],
		['menu\u0301-1234.pdf', ['men', 'ú-1234.pdf']],
	]

	for (const [name, parts] of cases) assert.deepEqual(splitFileName(name), parts)
})

test('accepts by type and by extension, as the browser does', () => {
	const cases: [name: string, type: string, accept: string | undefined, isAccepted: boolean][] = [
		['a.pdf', 'application/pdf', undefined, true],
		['a.pdf', 'application/pdf', 'application/pdf', true],
		['a.png', 'image/png', 'application/pdf, image/*', true],
		['A.HEIC', '', 'image/*,.heic', true],
		['a.mov', 'video/quicktime', 'image/*,.pdf', false],
		['pdf', '', '.pdf', false],
		['a.pdf', 'application/pdf', '*/*', true],
	]

	for (const [name, type, accept, isAccepted] of cases) assert.equal(matchesAccept({ name, type }, accept), isAccepted, `${name} in ${accept}`)
})

test('gives each file a key of its own, also when two are the same', () => {
	const keys = withKeys([file('a.pdf'), file('b.pdf'), file('a.pdf')]).map(({ key }) => key)

	assert.equal(new Set(keys).size, 3)
})

test('adds what fits and says what does not', () => {
	const a = file('a.pdf')
	const b = file('b.pdf')
	const big = file('big.pdf', { size: 11_000_000 })
	const video = file('video.mov', { type: 'video/quicktime' })
	const rules = { accept: '.pdf', max: 2, maxSize: 10_000_000 }
	const cases: [current: File[], chosen: File[], names: string[], message: string | undefined, rejected?: string[]][] = [
		[[], [a, b], ['a.pdf', 'b.pdf'], undefined],
		[[a], [file('a.pdf')], ['a.pdf'], undefined],
		[[a], [big], ['a.pdf'], '«big.pdf» no se ha añadido: el máximo es 10 MB.', ['big.pdf']],
		[[a], [video, b], ['a.pdf', 'b.pdf'], '«video.mov» no se ha añadido: ese tipo de archivo no se admite.', ['video.mov']],
		[[a, b], [file('c.pdf')], ['a.pdf', 'b.pdf'], '«c.pdf» no se ha añadido: solo caben 2.', ['c.pdf']],
		[[], [big, video], [], '2 archivos no se han añadido: el máximo es 10 MB y ese tipo de archivo no se admite.', ['big.pdf', 'video.mov']],
	]

	for (const [current, chosen, names, message, rejected = []] of cases) {
		const result = addFiles(current, chosen, rules, createTexts())
		assert.deepEqual({ message: result.message, names: result.files.map(({ name }) => name), rejected: result.rejected.map(({ name }) => name) }, { message, names, rejected })
	}
})

test('says the type of a file by the end of its name, if it has one', () => {
	const cases: [name: string, extension: string | undefined][] = [
		['CHANGELOG.md', 'MD'],
		['copia.tar.gz', 'GZ'],
		['.env', undefined],
		['LICENSE', undefined],
		['notas.borrador', undefined],
	]

	for (const [name, extension] of cases) assert.equal(fileExtension(name), extension)
})
