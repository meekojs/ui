import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { WhatsappChat, WhatsappMessage } from '../playground/shared/utils/whatsapp.ts'

import { canDeleteForAll, canEditMessage, filterChats, formatChatTime, lastMessage, previewMessage, replyTimeLeft } from '../playground/shared/utils/whatsapp.ts'

const HOUR = 60 * 60_000

const NOW = Date.parse('2026-12-28T15:00:00Z')

const message = (hoursAgo: number, from: WhatsappMessage['from'], more: Partial<WhatsappMessage> = {}): WhatsappMessage => ({ id: `${from}-${hoursAgo}`, at: NOW - hoursAgo * HOUR, from, text: 'Hola', ...more })

const chat = (id: string, name: string, more: Partial<WhatsappChat> = {}): WhatsappChat => ({ id, client: { id, address: '', email: '', name, phone: '+59170000001' }, isDone: false, messages: [message(Number(id), 'client')], unread: 0, ...more })

test('the time to answer counts from the last message of the client', () => {
	const cases: [string, WhatsappMessage[], number][] = [
		['their last one, and not ours', [message(30, 'client'), message(20, 'client'), message(1, 'us')], 4 * HOUR],
		['a day later there is none left', [message(24, 'client')], 0],
		['only ours', [message(1, 'us')], 0],
		['one that was taken out of here still counts', [message(20, 'client', { isHidden: true })], 4 * HOUR],
		['they are writing, but have not said it yet', [message(25, 'client'), message(0, 'client', { typing: true })], 0],
	]
	for (const [name, messages, left] of cases) assert.equal(replyTimeLeft({ messages }, NOW), left, name)
})

test('a view has its conversations, the last one first, and the one that is open', () => {
	const chats = [chat('3', 'Ana Rojas'), chat('1', 'Luis Medina', { unread: 2 }), chat('2', 'Inés Vega', { isDone: true })]
	const cases: [Parameters<typeof filterChats>[1], string[]][] = [
		[{ openId: '', text: '', view: 'open' }, ['1', '3']],
		[{ openId: '', text: '', view: 'unread' }, ['1']],
		[{ openId: '', text: '', view: 'done' }, ['2']],
		[{ openId: '3', text: '', view: 'unread' }, ['1', '3']],
		[{ openId: '', text: 'ines', view: 'done' }, ['2']],
		[{ openId: '', text: 'ines', view: 'open' }, []],
	]
	for (const [filter, ids] of cases)
		assert.deepEqual(
			filterChats(chats, filter).map(({ id }) => id),
			ids,
			JSON.stringify(filter),
		)
})

test('when it was said is its hour, yesterday or its date, where it is read', () => {
	const cases: [string, string, string][] = [
		['2026-12-28T14:05:00Z', 'UTC', '14:05'],
		['2026-12-27T23:30:00Z', 'UTC', 'Ayer'],
		['2026-12-27T23:30:00Z', 'Asia/Tokyo', '08:30'],
		['2026-12-25T10:00:00Z', 'UTC', '25/12/2026'],
	]
	// In Tokyo it is already the 29th, so it is asked from a little before.
	for (const [at, zone, text] of cases) assert.equal(formatChatTime(Date.parse(at), zone === 'UTC' ? NOW : NOW - HOUR, zone), text, `${at} ${zone}`)
})

test('the list says what the last message was, and if it was not sent', () => {
	const cases: [WhatsappMessage, string][] = [
		[message(1, 'client'), 'Hola'],
		[message(1, 'us', { status: 'read' }), 'Hola'],
		[message(1, 'us', { status: 'failed' }), 'No enviado: Hola'],
		[message(1, 'us', { files: [{ name: 'mesa.png' }], text: '' }), 'mesa.png'],
		[message(1, 'client', { text: '', typing: true }), 'Escribiendo…'],
		[message(1, 'us', { isDeleted: true, status: 'read', text: '' }), 'Eliminaste este mensaje'],
		[message(1, 'client', { isDeleted: true, text: '' }), 'Se eliminó este mensaje'],
	]
	for (const [last, text] of cases) assert.equal(previewMessage(last), text)
})

test('one that was taken out of here is not the last one', () => {
	const kept = message(2, 'client')
	assert.equal(lastMessage({ messages: [kept, message(1, 'us', { isHidden: true })] }), kept)
})

test('only ours can be changed for the client, once they have it and for a while', () => {
	const ours = (hoursAgo: number, more: Partial<WhatsappMessage> = {}) => message(hoursAgo, 'us', { status: 'read', ...more })
	const cases: [string, WhatsappMessage, { edit: boolean; remove: boolean }][] = [
		['just sent', ours(0.2), { edit: true, remove: true }],
		['fifteen minutes later', ours(0.25), { edit: false, remove: true }],
		['sixty hours later', ours(60), { edit: false, remove: false }],
		['only files', ours(0, { files: [{ name: 'mesa.png' }], text: '' }), { edit: false, remove: true }],
		['on its way', ours(0, { status: 'sending' }), { edit: false, remove: false }],
		['it failed', ours(0, { status: 'failed' }), { edit: false, remove: false }],
		['already taken back', ours(0, { isDeleted: true, text: '' }), { edit: false, remove: false }],
		['of the client', message(0, 'client'), { edit: false, remove: false }],
	]
	for (const [name, one, can] of cases) assert.deepEqual({ edit: canEditMessage(one, NOW), remove: canDeleteForAll(one, NOW) }, can, name)
})
