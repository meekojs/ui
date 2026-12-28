import assert from 'node:assert/strict'
import { test } from 'node:test'

import { avatarInitials, avatarTone } from '../src/app/utils/avatar.ts'

test('takes the first letter of the first and the last word', () => {
	const cases: [name: string, initials: string][] = [
		['Lucía Paredes', 'LP'],
		['Marta', 'M'],
		['María del Carmen Rojas', 'MR'],
		['  ana   torres  ', 'AT'],
		['', ''],
		['   ', ''],
		['Óscar Íñiguez', 'ÓÍ'],
		['(Ana) Ruiz', 'AR'],
		['E\u0301rika Sol', 'ÉS'],
		['𝒜lba 🚀', '𝒜🚀'],
		['👩‍💻 Equipo', '👩‍💻E'],
	]

	for (const [name, initials] of cases) assert.equal(avatarInitials(name), initials, `"${name}"`)
})

test('gives a person the same color however the name is written', () => {
	const tones = ['Érika Sol', '  érika   SOL ', 'E\u0301rika Sol'].map(avatarTone)

	assert.equal(new Set(tones).size, 1)
})

test('spreads the names over the six colors', () => {
	const tones = new Set(Array.from({ length: 60 }, (_, index) => avatarTone(`Persona ${index}`)))

	assert.deepEqual(Array.from(tones).sort(), [0, 1, 2, 3, 4, 5])
})
